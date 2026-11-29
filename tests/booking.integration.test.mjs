import test from "node:test";
import assert from "node:assert/strict";
import pg from "pg";
import { randomUUID } from "node:crypto";
import { createBookingHttp } from "../lib/booking-http.mjs";
import {
  SEEDED_SERVICE_ID,
  addException,
  book,
  cancelByToken,
  formatChf,
  joinWaitlist,
  listSlots,
  renderIcs,
  rescheduleByToken,
} from "../lib/booking.mjs";
import { zurichLocalToUtc } from "../lib/zurich-time.mjs";

const skip = process.env.TEST_DATABASE !== "1";
const secret = "booking-auth-secret-32-characters-min";

async function resetSettings(pool) {
  await pool.query("UPDATE booking_settings SET min_lead_minutes = 0, max_horizon_days = 90, email_required = false, location_label = 'En Condémine 17, 1315 La Sarraz'");
}

test("booking engine", { skip }, async (t) => {
  const pool = new pg.Pool({ max: 12 });
  try {
    await t.test("seeds the single published session and keeps e-mail optional", async () => {
      const service = await pool.query("SELECT name, duration_minutes, price_cents, buffer_before, buffer_after, active, needs_confirmation FROM services WHERE id = $1", [SEEDED_SERVICE_ID]);
      assert.equal(service.rows[0].name, "Séance de Shiatsu");
      assert.equal(service.rows[0].duration_minutes, 60);
      assert.equal(service.rows[0].price_cents, 12000);
      assert.equal(service.rows[0].buffer_before, 0);
      assert.equal(service.rows[0].active, true);
      assert.equal(service.rows[0].needs_confirmation, true);
      assert.match(formatChf(12000), /CHF/);
      assert.match(formatChf(12000), /120/);
      const settings = await pool.query("SELECT email_required, location_label, min_lead_minutes FROM booking_settings WHERE id = true");
      assert.equal(settings.rows[0].email_required, false);
      assert.equal(settings.rows[0].location_label, "En Condémine 17, 1315 La Sarraz");
      const columns = await pool.query("SELECT column_name FROM information_schema.columns WHERE table_name = 'appointments'");
      assert.equal(columns.rows.some((row) => row.column_name === "motif" || row.column_name === "reason"), false);
    });

    await t.test("skips slots that touch the missing or repeated hour", async () => {
      const resource = (await pool.query("INSERT INTO resources (name) VALUES ('Salle DST') RETURNING id")).rows[0].id;
      const service = (await pool.query("INSERT INTO services (name, duration_minutes, price_cents, active) VALUES ('DST', 30, 0, true) RETURNING id")).rows[0].id;
      await pool.query("INSERT INTO weekly_hours (resource_id, weekday, opens_at, closes_at) VALUES ($1, 7, '01:00', '04:00')", [resource]);
      try {
        const spring = await listSlots(pool, { serviceId: service, date: "2026-03-29", now: new Date("2026-03-01T00:00:00Z"), resourceId: resource });
        assert.deepEqual(spring.slots.map((slot) => slot.start.toISOString()), [
          "2026-03-29T00:00:00.000Z",
          "2026-03-29T01:00:00.000Z",
          "2026-03-29T01:30:00.000Z",
        ]);
        const autumn = await listSlots(pool, { serviceId: service, date: "2026-10-25", now: new Date("2026-10-01T00:00:00Z"), resourceId: resource });
        assert.deepEqual(autumn.slots.map((slot) => slot.start.toISOString()), [
          "2026-10-24T23:00:00.000Z",
          "2026-10-25T02:00:00.000Z",
          "2026-10-25T02:30:00.000Z",
        ]);
        assert.equal(zurichLocalToUtc(2026, 3, 29, 2, 30).ok, false);
      } finally {
        await pool.query("DELETE FROM weekly_hours WHERE resource_id = $1", [resource]);
        await pool.query("DELETE FROM services WHERE id = $1", [service]);
        await pool.query("DELETE FROM resources WHERE id = $1", [resource]);
      }
    });

    await t.test("books, replays, cancels, reschedules and keeps the outbox unsent", async () => {
      await resetSettings(pool);
      const resource = (await pool.query("INSERT INTO resources (name) VALUES ('Salle flow') RETURNING id")).rows[0].id;
      const service = (await pool.query("INSERT INTO services (name, duration_minutes, buffer_before, buffer_after, price_cents, active) VALUES ('Flow', 60, 0, 15, 100, true) RETURNING id")).rows[0].id;
      await pool.query("INSERT INTO weekly_hours (resource_id, weekday, opens_at, closes_at) VALUES ($1, 4, '09:00', '12:00')", [resource]);
      const now = new Date("2026-12-01T08:00:00Z");
      const date = "2026-12-03";
      try {
        const slots = await listSlots(pool, { serviceId: service, date, now, resourceId: resource });
        assert.equal(slots.slots[0].start.toISOString(), "2026-12-03T08:00:00.000Z");
        const key = randomUUID();
        const first = await book(pool, {
          serviceId: service, resourceId: resource, date, start: slots.slots[0].start, now,
          contactName: "Alex Exemple", contactPhone: "079 000 00 01", contactEmail: "", idempotencyKey: key, authSecret: secret,
        });
        assert.equal(first.ok, true);
        assert.equal(first.appointment.contact_email, null);
        const replay = await book(pool, {
          serviceId: service, resourceId: resource, date, start: slots.slots[1].start, now,
          contactName: "Autre", contactPhone: "079 000 00 02", contactEmail: "a@example.invalid", idempotencyKey: key, authSecret: secret,
        });
        assert.equal(replay.replay, true);
        assert.equal(replay.token, first.token);
        assert.equal(replay.appointment.contact_name, "Alex Exemple");
        const outbox = await pool.query("SELECT kind, sent_at, payload FROM notification_outbox WHERE appointment_id = $1 AND kind = 'confirmation'", [first.appointment.id]);
        assert.equal(outbox.rows[0].kind, "confirmation");
        assert.equal(outbox.rows[0].sent_at, null);
        assert.equal(outbox.rows[0].payload.channel, "none");
        const blocked = await book(pool, {
          serviceId: service, resourceId: resource, date, start: slots.slots[1].start, now,
          contactName: "Blair Exemple", contactPhone: "0790000003", contactEmail: "", idempotencyKey: randomUUID(), authSecret: secret,
        });
        assert.equal(blocked.ok, false);
        const later = slots.slots[2];
        const moved = await rescheduleByToken(pool, { token: first.token, date, start: later.start, authSecret: secret, now });
        assert.equal(moved.ok, true);
        assert.equal(new Date(moved.appointment.starts_at).toISOString(), later.start.toISOString());
        await joinWaitlist(pool, { serviceId: service, resourceId: resource, contactName: "Camille Exemple", contactPhone: "+41 79 000 00 04", contactEmail: "" });
        const cancelled = await cancelByToken(pool, first.token, secret);
        assert.equal(cancelled.appointment.status, "cancelled");
        const waiting = await pool.query("SELECT kind, sent_at FROM notification_outbox WHERE appointment_id = $1 AND kind = 'waitlist_available'", [first.appointment.id]);
        assert.equal(waiting.rows[0].sent_at, null);
        const ics = renderIcs(moved.appointment, "En Condémine 17, 1315 La Sarraz");
        assert.match(ics, /BEGIN:VCALENDAR/);
        assert.match(ics, /DTSTART:20261203T100000Z/);
        assert.doesNotMatch(ics, /motif|douleur|médecine/i);
        const missingPhone = await book(pool, {
          serviceId: service, resourceId: resource, date, start: slots.slots[0].start, now,
          contactName: "Alex Exemple", contactPhone: "", contactEmail: "", idempotencyKey: randomUUID(), authSecret: secret,
        });
        assert.equal(missingPhone.ok, false);
        assert.match(missingPhone.message, /téléphone/i);
      } finally {
        await pool.query("DELETE FROM notification_outbox WHERE appointment_id IN (SELECT id FROM appointments WHERE resource_id = $1) OR dedupe_key LIKE 'waitlist:%'", [resource]);
        await pool.query("DELETE FROM appointments WHERE resource_id = $1", [resource]);
        await pool.query("DELETE FROM waitlist_entries WHERE resource_id = $1", [resource]);
        await pool.query("DELETE FROM weekly_hours WHERE resource_id = $1", [resource]);
        await pool.query("DELETE FROM services WHERE id = $1", [service]);
        await pool.query("DELETE FROM resources WHERE id = $1", [resource]);
      }
    });

    await t.test("eight simultaneous bookings produce a single confirmed appointment", async () => {
      const resource = (await pool.query("INSERT INTO resources (name) VALUES ('Salle course') RETURNING id")).rows[0].id;
      const service = (await pool.query("INSERT INTO services (name, duration_minutes, price_cents, active) VALUES ('Course', 60, 0, true) RETURNING id")).rows[0].id;
      await pool.query("INSERT INTO weekly_hours (resource_id, weekday, opens_at, closes_at) VALUES ($1, 4, '09:00', '12:00')", [resource]);
      const now = new Date("2026-12-01T08:00:00Z");
      const start = "2026-12-03T08:00:00.000Z";
      try {
        const results = await Promise.all(Array.from({ length: 8 }, (_, index) => book(pool, {
          serviceId: service,
          resourceId: resource,
          date: "2026-12-03",
          start,
          now,
          contactName: `Personne ${index}`,
          contactPhone: `079000010${index}`,
          contactEmail: "",
          idempotencyKey: randomUUID(),
          authSecret: secret,
        })));
        assert.equal(results.filter((result) => result.ok).length, 1);
        const count = await pool.query("SELECT count(*)::int AS n FROM appointments WHERE resource_id = $1 AND status = 'confirmed'", [resource]);
        assert.equal(count.rows[0].n, 1);
      } finally {
        await pool.query("DELETE FROM notification_outbox WHERE appointment_id IN (SELECT id FROM appointments WHERE resource_id = $1)", [resource]);
        await pool.query("DELETE FROM appointments WHERE resource_id = $1", [resource]);
        await pool.query("DELETE FROM weekly_hours WHERE resource_id = $1", [resource]);
        await pool.query("DELETE FROM services WHERE id = $1", [service]);
        await pool.query("DELETE FROM resources WHERE id = $1", [resource]);
      }
    });

    await t.test("the public page names the provisional session and has no consultation motive", async () => {
      const http = createBookingHttp(pool, { siteOrigin: "http://cabinet.local", secureCookies: false, authSecret: secret, trustProxy: false, now: () => new Date("2026-12-01T08:00:00Z") });
      const response = await http.servicesGet();
      const body = await response.text();
      assert.equal(response.status, 200);
      assert.match(body, /Séance de Shiatsu/);
      assert.match(body, /En Condémine 17, 1315 La Sarraz/);
      assert.doesNotMatch(body, /à confirmer|à valider|site actuel|Maquette/i);
      assert.doesNotMatch(body, /motif|raison/i);
      const admin = await http.adminAppointments(new Request("http://cabinet.local/admin/rendez-vous"));
      assert.equal(admin.status, 303);
      assert.match(admin.headers.get("location"), /\/admin\/connexion/);
    });

    await t.test("a vacation and the lead time remove slots", async () => {
      const resource = (await pool.query("INSERT INTO resources (name) VALUES ('Salle regles') RETURNING id")).rows[0].id;
      const service = (await pool.query("INSERT INTO services (name, duration_minutes, price_cents, active) VALUES ('Regles', 60, 0, true) RETURNING id")).rows[0].id;
      await pool.query("INSERT INTO weekly_hours (resource_id, weekday, opens_at, closes_at) VALUES ($1, 4, '09:00', '12:00')", [resource]);
      const start = zurichLocalToUtc(2026, 12, 3, 9, 0).utc;
      const end = zurichLocalToUtc(2026, 12, 3, 12, 0).utc;
      await addException(pool, { resourceId: resource, kind: "vacation", start, end });
      try {
        const closed = await listSlots(pool, { serviceId: service, date: "2026-12-03", now: new Date("2026-12-01T08:00:00Z"), resourceId: resource });
        assert.equal(closed.slots.length, 0);
        await pool.query("DELETE FROM schedule_exceptions WHERE resource_id = $1", [resource]);
        await pool.query("UPDATE booking_settings SET min_lead_minutes = 10080");
        const tooSoon = await listSlots(pool, { serviceId: service, date: "2026-12-03", now: new Date("2026-12-01T08:00:00Z"), resourceId: resource });
        assert.equal(tooSoon.slots.length, 0);
      } finally {
        await resetSettings(pool);
        await pool.query("DELETE FROM schedule_exceptions WHERE resource_id = $1", [resource]);
        await pool.query("DELETE FROM weekly_hours WHERE resource_id = $1", [resource]);
        await pool.query("DELETE FROM services WHERE id = $1", [service]);
        await pool.query("DELETE FROM resources WHERE id = $1", [resource]);
      }
    });
  } finally {
    await pool.end();
  }
});
