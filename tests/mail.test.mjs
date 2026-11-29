import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import pg from "pg";
import { randomUUID } from "node:crypto";
import { book, cancelByToken, joinWaitlist, listSlots } from "../lib/booking.mjs";
import { backoffDelayMs, processOutbox, renderMail } from "../lib/mail.mjs";
import { purgeExpired } from "../lib/retention.mjs";
import { legacyRedirects } from "../lib/redirects.mjs";
import { businessJsonLd, publicPaths } from "../lib/public-site.mjs";

const skip = process.env.TEST_DATABASE !== "1";
const secret = "booking-auth-secret-32-characters-min";

test("mail backoff grows and then stops", () => {
  assert.equal(backoffDelayMs(1), 60_000);
  assert.equal(backoffDelayMs(2), 120_000);
  assert.equal(backoffDelayMs(3), 240_000);
  assert.equal(backoffDelayMs(5), null);
});

test("confirmation mail is sober French and carries an ICS", () => {
  const message = renderMail("confirmation", {
    to: "a@example.invalid",
    name: "Alex Exemple",
    when: "jeudi 3 décembre 2026 à 9 h 00",
    serviceName: "Séance de Shiatsu",
    price: "CHF 120.00",
    location: "En Condémine 17, 1315 La Sarraz",
    manageUrl: "http://127.0.0.1:8080/rendez-vous/jeton",
    ics: "BEGIN:VCALENDAR\r\nEND:VCALENDAR\r\n",
  });
  assert.match(message.subject, /réservée/i);
  assert.match(message.text, /jeudi 3 décembre 2026 à 9 h 00/);
  assert.match(message.text, /En Condémine 17/);
  assert.match(message.html, /#f5f1e8/);
  assert.equal(message.attachments[0].filename, "rendez-vous.ics");
  assert.match(message.attachments[0].content, /BEGIN:VCALENDAR/);
  assert.doesNotMatch(`${message.text} ${message.html}`, /motif|douleur|médecine|guérir/i);
});

test("legacy Wix paths redirect permanently to the new routes", () => {
  const bySource = new Map(legacyRedirects.map((row) => [row.source, row]));
  assert.equal(bySource.get("/reservation").destination, "/reserver");
  assert.equal(bySource.get("/questions-fréquentes").destination, "/questions");
  assert.equal(bySource.get("/blog-1").destination, "/blog");
  assert.equal(bySource.get("/remerciement").destination, "/reserver");
  assert.equal(
    bySource.get("/post/le-shiatsu-à-la-sarraz-au-cœur-du-canton-de-vaud-bien-être-et-équilibre-au-service-de-votre-santé").destination,
    "/blog/le-shiatsu-a-la-sarraz",
  );
  assert.equal(bySource.get("/profile/:member/profile").destination, "/a-propos");
  assert.equal(bySource.get("/blog-1/tags/:tag").destination, "/blog");
  for (const row of legacyRedirects) assert.equal(row.permanent, true);
  assert.match(readFileSync("next.config.mjs", "utf8"), /legacyRedirects/);
});

test("public SEO lists real pages and does not invent opening hours", () => {
  assert.ok(publicPaths.includes("/"));
  assert.ok(publicPaths.includes("/seance"));
  assert.ok(publicPaths.includes("/confidentialite"));
  assert.equal(publicPaths.some((path) => path.startsWith("/admin")), false);
  const data = businessJsonLd("https://maicsteinmann.ch");
  assert.equal(data["@type"], "HealthAndBeautyBusiness");
  assert.equal(data.address.streetAddress, "En Condémine 17");
  assert.equal(data.address.postalCode, "1315");
  assert.equal(data.address.addressLocality, "La Sarraz");
  assert.equal(data.telephone, "+41788538678");
  assert.equal("openingHours" in data, false);
  assert.equal("openingHoursSpecification" in data, false);
  assert.match(data.image, /\/media\/portrait-1600\.webp$/);
  const layout = readFileSync("app/layout.tsx", "utf8");
  assert.match(layout, /index:false/);
  assert.match(layout, /portrait-1600\.webp/);
  const privacy = readFileSync("app/confidentialite/page.tsx", "utf8");
  assert.match(privacy, /e-mail est facultatif|L’e-mail est facultatif/);
  assert.match(privacy, /aucun cookie publicitaire|pas de traceur/i);
  assert.match(privacy, /délai configuré|durée de conservation/i);
  assert.doesNotMatch(privacy, /Google Analytics|bandeau|cookie de suivi/i);
});

test("outbox delivery is idempotent, retries, and purges only old rows", { skip }, async () => {
  const pool = new pg.Pool({ max: 4 });
  const resource = (await pool.query("INSERT INTO resources (name) VALUES ('Salle courriel') RETURNING id")).rows[0].id;
  const service = (await pool.query(
    "INSERT INTO services (name, duration_minutes, price_cents, active) VALUES ('Courriel', 60, 12000, true) RETURNING id",
  )).rows[0].id;
  await pool.query("INSERT INTO weekly_hours (resource_id, weekday, opens_at, closes_at) VALUES ($1, 4, '09:00', '12:00')", [resource]);
  await pool.query("UPDATE booking_settings SET retention_days = NULL, email_required = false, location_label = 'En Condémine 17, 1315 La Sarraz'");
  const now = new Date("2026-12-01T08:00:00Z");
  const sent = [];
  const transport = {
    async sendMail(message) {
      if (message.to === "panne@example.invalid") throw new Error("smtp down");
      sent.push(message);
      return { messageId: `test-${sent.length}` };
    },
  };
  try {
    const slots = await listSlots(pool, { serviceId: service, date: "2026-12-03", now, resourceId: resource });
    const booked = await book(pool, {
      serviceId: service,
      resourceId: resource,
      date: "2026-12-03",
      start: slots.slots[0].start,
      now,
      contactName: "Alex Exemple",
      contactPhone: "079 000 00 01",
      contactEmail: "alex@example.invalid",
      idempotencyKey: randomUUID(),
      authSecret: secret,
    });
    assert.equal(booked.ok, true);
    const before = await processOutbox(pool, {
      now: new Date("2020-01-01T00:00:00Z"),
      transport,
      practitionerEmail: "cabinet@example.invalid",
      from: "cabinet@localhost",
      siteOrigin: "http://127.0.0.1:8080",
      authSecret: secret,
    });
    assert.equal(before.length, 0);
    const due = new Date("2026-12-02T08:00:00Z");
    const first = await processOutbox(pool, {
      now: due,
      transport,
      practitionerEmail: "cabinet@example.invalid",
      from: "cabinet@localhost",
      siteOrigin: "http://127.0.0.1:8080",
      authSecret: secret,
    });
    assert.ok(first.length >= 2);
    const clientMail = sent.find((message) => message.to === "alex@example.invalid" && /réservée/i.test(message.subject));
    const practitioner = sent.find((message) => message.to === "cabinet@example.invalid");
    assert.ok(clientMail);
    assert.match(clientMail.attachments[0].content, /BEGIN:VCALENDAR/);
    assert.ok(practitioner);
    assert.match(practitioner.text, /Alex Exemple/);
    assert.doesNotMatch(practitioner.text, /jeton|rendez-vous\//);
    const again = await processOutbox(pool, {
      now: due,
      transport,
      practitionerEmail: "cabinet@example.invalid",
      from: "cabinet@localhost",
      siteOrigin: "http://127.0.0.1:8080",
      authSecret: secret,
    });
    assert.equal(again.length, 0);
    const sentCount = sent.length;
    await pool.query(
      "INSERT INTO notification_outbox (appointment_id, kind, dedupe_key, run_at, payload) VALUES ($1, 'confirmation', $2, $3, $4::jsonb)",
      [booked.appointment.id, `${booked.appointment.id}:confirmation:retry`, due, JSON.stringify({ channel: "email", to: "panne@example.invalid" })],
    );
    await processOutbox(pool, {
      now: due,
      transport,
      practitionerEmail: "cabinet@example.invalid",
      from: "cabinet@localhost",
      siteOrigin: "http://127.0.0.1:8080",
      authSecret: secret,
    });
    const failed = await pool.query("SELECT attempts, sent_at, last_error, run_at FROM notification_outbox WHERE dedupe_key = $1", [`${booked.appointment.id}:confirmation:retry`]);
    assert.equal(failed.rows[0].sent_at, null);
    assert.equal(failed.rows[0].attempts, 1);
    assert.match(failed.rows[0].last_error, /smtp down/);
    assert.ok(new Date(failed.rows[0].run_at) > due);
    assert.equal(sent.length, sentCount);

    await joinWaitlist(pool, {
      serviceId: service,
      resourceId: resource,
      contactName: "Camille Exemple",
      contactPhone: "079 000 00 04",
      contactEmail: "camille@example.invalid",
    });
    await cancelByToken(pool, booked.token, secret);
    await processOutbox(pool, {
      now: due,
      transport,
      practitionerEmail: "cabinet@example.invalid",
      from: "cabinet@localhost",
      siteOrigin: "http://127.0.0.1:8080",
      authSecret: secret,
    });
    assert.ok(sent.some((message) => message.to === "alex@example.invalid" && /annulée/i.test(message.subject)));
    assert.ok(sent.some((message) => message.to === "camille@example.invalid" && /place/i.test(message.subject)));

    await pool.query(
      "UPDATE appointments SET starts_at = $2, ends_at = $3, occupied = tstzrange($2, $3, '[)') WHERE id = $1",
      [booked.appointment.id, new Date("2020-01-02T09:00:00Z"), new Date("2020-01-02T10:00:00Z")],
    );
    const kept = await purgeExpired(pool, new Date("2026-01-01T00:00:00Z"));
    assert.equal(kept.deleted, 0);
    await pool.query("UPDATE booking_settings SET retention_days = 30");
    const purged = await purgeExpired(pool, new Date("2026-01-01T00:00:00Z"));
    assert.equal(purged.deleted, 1);
    const left = await pool.query("SELECT id FROM appointments WHERE id = $1", [booked.appointment.id]);
    assert.equal(left.rowCount, 0);
  } finally {
    await pool.query("DELETE FROM notification_outbox WHERE appointment_id IN (SELECT id FROM appointments WHERE resource_id = $1) OR dedupe_key LIKE 'waitlist:%'", [resource]);
    await pool.query("DELETE FROM appointments WHERE resource_id = $1", [resource]);
    await pool.query("DELETE FROM waitlist_entries WHERE resource_id = $1", [resource]);
    await pool.query("DELETE FROM weekly_hours WHERE resource_id = $1", [resource]);
    await pool.query("DELETE FROM services WHERE id = $1", [service]);
    await pool.query("DELETE FROM resources WHERE id = $1", [resource]);
    await pool.query("UPDATE booking_settings SET retention_days = NULL");
    await pool.end();
  }
});
