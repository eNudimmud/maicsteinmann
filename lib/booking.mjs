import { createHash, randomBytes, randomUUID } from "node:crypto";
import { writeAudit } from "./audit.mjs";
import { decryptString, encryptString } from "./secret-box.mjs";
import { formatZurich, isoWeekday, parseDateParts, zurichDayBounds, zurichLocalToUtc } from "./zurich-time.mjs";

export const SEEDED_RESOURCE_ID = "00000000-0000-4000-8000-000000000001";
export const SEEDED_SERVICE_ID = "00000000-0000-4000-8000-000000000002";
const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function hashToken(token) {
  return createHash("sha256").update(token).digest();
}

export function normalizeName(value) {
  const name = String(value || "").trim().replace(/\s+/g, " ");
  if (name.length < 2 || name.length > 120) return null;
  return name;
}

export function normalizePhone(value) {
  const trimmed = String(value || "").trim();
  const digits = trimmed.replace(/\D/g, "");
  if (digits.length < 8 || digits.length > 15 || trimmed.length > 30) return null;
  return trimmed;
}

export function normalizeEmail(value, required) {
  const trimmed = String(value || "").trim().toLowerCase();
  if (!trimmed) return required ? null : "";
  if (trimmed.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return null;
  return trimmed;
}

export function formatChf(cents) {
  const amount = (Number(cents) / 100).toLocaleString("fr-CH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `CHF ${amount}`;
}

function minutesOf(value) {
  const [hour, minute] = String(value).slice(0, 5).split(":").map(Number);
  return hour * 60 + minute;
}

function overlaps(start, end, otherStart, otherEnd) {
  return start < new Date(otherEnd) && new Date(otherStart) < end;
}

async function loadService(client, serviceId) {
  const result = await client.query(
    "SELECT id, name, duration_minutes, buffer_before, buffer_after, price_cents, active, needs_confirmation FROM services WHERE id = $1",
    [serviceId],
  );
  return result.rows[0] || null;
}

async function loadSettings(client) {
  const result = await client.query("SELECT min_lead_minutes, max_horizon_days, email_required, location_label FROM booking_settings WHERE id = true");
  return result.rows[0] || { min_lead_minutes: 0, max_horizon_days: 90, email_required: false, location_label: "" };
}

function localSlots(year, month, day, openMin, closeMin, duration) {
  const slots = [];
  for (let cursor = openMin; cursor + duration <= closeMin; cursor += duration) {
    const endTotal = cursor + duration;
    if (Math.floor(endTotal / 60) > 23) continue;
    const start = zurichLocalToUtc(year, month, day, Math.floor(cursor / 60), cursor % 60);
    const end = zurichLocalToUtc(year, month, day, Math.floor(endTotal / 60), endTotal % 60);
    if (!start.ok || !end.ok || end.utc <= start.utc) continue;
    slots.push({ start: start.utc, end: end.utc });
  }
  return slots;
}

export async function listActiveServices(client) {
  const result = await client.query(
    `SELECT s.id, s.name, s.duration_minutes, s.buffer_before, s.buffer_after, s.price_cents, s.needs_confirmation, b.location_label
     FROM services s CROSS JOIN booking_settings b
     WHERE s.active = true
     ORDER BY s.name`,
  );
  return result.rows;
}

export async function listSlots(client, { serviceId, date, now = new Date(), resourceId = SEEDED_RESOURCE_ID, ignoreAppointmentId = null }) {
  const day = parseDateParts(date);
  if (!day) return { ok: false, error: "date" };
  const service = await loadService(client, serviceId);
  if (!service?.active) return { ok: false, error: "inactive" };
  const settings = await loadSettings(client);
  const weekday = isoWeekday(day.year, day.month, day.day);
  const hours = await client.query(
    "SELECT opens_at, closes_at FROM weekly_hours WHERE resource_id = $1 AND weekday = $2 ORDER BY opens_at",
    [resourceId, weekday],
  );
  const bounds = zurichDayBounds(day.year, day.month, day.day);
  const from = new Date(bounds.start.getTime() - 4 * 60 * 60 * 1000);
  const to = new Date(bounds.end.getTime() + 4 * 60 * 60 * 1000);
  const busy = await client.query(
    "SELECT lower(occupied) AS start_at, upper(occupied) AS end_at FROM appointments WHERE resource_id = $1 AND status <> 'cancelled' AND occupied && tstzrange($2, $3, '[)') AND ($4::uuid IS NULL OR id <> $4)",
    [resourceId, from, to, ignoreAppointmentId],
  );
  const blocked = await client.query(
    "SELECT lower(blocked) AS start_at, upper(blocked) AS end_at FROM schedule_exceptions WHERE resource_id = $1 AND blocked && tstzrange($2, $3, '[)')",
    [resourceId, from, to],
  );
  const lead = new Date(now.getTime() + Number(settings.min_lead_minutes) * 60_000);
  const horizon = new Date(now.getTime() + Number(settings.max_horizon_days) * 86_400_000);
  const slots = [];
  for (const row of hours.rows) {
    for (const slot of localSlots(day.year, day.month, day.day, minutesOf(row.opens_at), minutesOf(row.closes_at), service.duration_minutes)) {
      if (slot.start < lead || slot.start > horizon) continue;
      const occupiedStart = new Date(slot.start.getTime() - service.buffer_before * 60_000);
      const occupiedEnd = new Date(slot.end.getTime() + service.buffer_after * 60_000);
      const taken = busy.rows.some((range) => overlaps(occupiedStart, occupiedEnd, range.start_at, range.end_at));
      const closed = blocked.rows.some((range) => overlaps(occupiedStart, occupiedEnd, range.start_at, range.end_at));
      if (taken || closed) continue;
      slots.push({ ...slot, label: formatZurich(slot.start).time });
    }
  }
  return { ok: true, service, settings, slots, hoursConfigured: hours.rows.length > 0 };
}

async function enqueue(client, appointmentId, kind, dedupe, payload, runAt = null) {
  await client.query(
    "INSERT INTO notification_outbox (appointment_id, kind, dedupe_key, run_at, payload) VALUES ($1, $2, $3, COALESCE($4, now()), $5::jsonb)",
    [appointmentId, kind, dedupe, runAt, JSON.stringify(payload)],
  );
}

async function enqueueReminder(client, appointment, email, start, now) {
  const remindAt = new Date(start.getTime() - 24 * 60 * 60 * 1000);
  if (!email || remindAt <= now) return;
  await enqueue(client, appointment.id, "reminder", `${appointment.id}:reminder:${start.toISOString()}`, {
    channel: "email",
    startsAt: start.toISOString(),
  }, remindAt);
}

async function readReplay(client, idempotencyKey, authSecret) {
  const existing = await client.query(
    `SELECT a.id, a.service_id, a.resource_id, a.starts_at, a.ends_at, a.contact_name, a.contact_phone, a.contact_email, a.status, t.token_encrypted
     FROM appointments a LEFT JOIN appointment_tokens t ON t.appointment_id = a.id
     WHERE a.idempotency_key = $1`,
    [idempotencyKey],
  );
  if (!existing.rowCount) return null;
  const row = existing.rows[0];
  return { ok: true, replay: true, appointment: row, token: row.token_encrypted ? decryptString(row.token_encrypted, authSecret) : null };
}

export async function book(pool, input) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(input.idempotencyKey || ""))) {
    return { ok: false, error: "validation", message: "La demande est incomplète." };
  }
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const replay = await readReplay(client, input.idempotencyKey, input.authSecret);
    if (replay) {
      await client.query("COMMIT");
      return replay;
    }
    const name = normalizeName(input.contactName);
    const phone = normalizePhone(input.contactPhone);
    const settings = await loadSettings(client);
    const email = normalizeEmail(input.contactEmail, settings.email_required);
    if (!name || !phone || email === null) {
      await client.query("ROLLBACK");
      return { ok: false, error: "validation", message: !phone ? "Le téléphone est obligatoire." : email === null && settings.email_required ? "L'e-mail est obligatoire." : "Vérifiez le nom, le téléphone et l'e-mail." };
    }
    const resourceId = input.resourceId || SEEDED_RESOURCE_ID;
    const locked = await client.query("SELECT id FROM resources WHERE id = $1 FOR UPDATE", [resourceId]);
    if (!locked.rowCount) {
      await client.query("ROLLBACK");
      return { ok: false, error: "unavailable", message: "Ce créneau n'est pas disponible." };
    }
    const offered = await listSlots(client, { serviceId: input.serviceId, date: input.date, now: input.now || new Date(), resourceId });
    const chosen = offered.ok ? offered.slots.find((slot) => slot.start.toISOString() === new Date(input.start).toISOString()) : null;
    if (!chosen) {
      await client.query("ROLLBACK");
      return { ok: false, error: "unavailable", message: "Ce créneau n'est pas disponible." };
    }
    const service = offered.service;
    const occupiedStart = new Date(chosen.start.getTime() - service.buffer_before * 60_000);
    const occupiedEnd = new Date(chosen.end.getTime() + service.buffer_after * 60_000);
    const inserted = await client.query(
      `INSERT INTO appointments (resource_id, service_id, starts_at, ends_at, occupied, contact_name, contact_phone, contact_email, idempotency_key)
       VALUES ($1, $2, $3, $4, tstzrange($5, $6, '[)'), $7, $8, $9, $10)
       RETURNING id, service_id, resource_id, starts_at, ends_at, contact_name, contact_phone, contact_email, status`,
      [resourceId, input.serviceId, chosen.start, chosen.end, occupiedStart, occupiedEnd, name, phone, email || null, input.idempotencyKey],
    );
    const appointment = inserted.rows[0];
    const token = randomBytes(32).toString("base64url");
    await client.query(
      "INSERT INTO appointment_tokens (token_hash, appointment_id, expires_at, token_encrypted) VALUES ($1, $2, $3, $4)",
      [hashToken(token), appointment.id, new Date(chosen.end.getTime() + TOKEN_TTL_MS), encryptString(token, input.authSecret)],
    );
    await enqueue(client, appointment.id, "confirmation", `${appointment.id}:confirmation`, { channel: email ? "email" : "none" });
    await enqueue(client, appointment.id, "practitioner", `${appointment.id}:practitioner`, { channel: "email" });
    await enqueueReminder(client, appointment, email, chosen.start, input.now || new Date());
    await client.query("COMMIT");
    return { ok: true, replay: false, appointment, token };
  } catch (error) {
    try { await client.query("ROLLBACK"); } catch { /* already aborted */ }
    if (error.code === "23P01") return { ok: false, error: "conflict", message: "Ce créneau vient d'être pris." };
    if (error.code === "23505") return readReplay(pool, input.idempotencyKey, input.authSecret).then((row) => row || { ok: false, error: "conflict", message: "Ce créneau vient d'être pris." });
    throw error;
  } finally {
    client.release();
  }
}

export async function getByToken(client, token) {
  if (typeof token !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(token)) return { ok: false, error: "unknown" };
  const result = await client.query(
    `SELECT a.id, a.service_id, a.resource_id, a.starts_at, a.ends_at, a.status, a.contact_name, a.contact_phone, a.contact_email,
            s.name AS service_name, s.duration_minutes, s.price_cents, s.needs_confirmation, t.expires_at
     FROM appointment_tokens t
     JOIN appointments a ON a.id = t.appointment_id
     JOIN services s ON s.id = a.service_id
     WHERE t.token_hash = $1`,
    [hashToken(token)],
  );
  const row = result.rows[0];
  if (!row) return { ok: false, error: "unknown" };
  if (new Date(row.expires_at) <= new Date()) return { ok: false, error: "expired" };
  const settings = await loadSettings(client);
  return { ok: true, appointment: row, settings, token };
}

export async function cancelByToken(pool, token, authSecret) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const current = await getByToken(client, token);
    if (!current.ok) {
      await client.query("ROLLBACK");
      return current;
    }
    if (current.appointment.status === "cancelled") {
      await client.query("COMMIT");
      return current;
    }
    await client.query("SELECT id FROM resources WHERE id = $1 FOR UPDATE", [current.appointment.resource_id]);
    await client.query("UPDATE appointments SET status = 'cancelled' WHERE id = $1 AND status = 'confirmed'", [current.appointment.id]);
    await enqueue(client, current.appointment.id, "cancellation", `${current.appointment.id}:cancellation`, { channel: current.appointment.contact_email ? "email" : "none" });
    await enqueue(client, current.appointment.id, "practitioner_cancellation", `${current.appointment.id}:practitioner:cancellation`, { channel: "email" });
    const waiting = await client.query("SELECT id, contact_email FROM waitlist_entries WHERE service_id = $1 AND status = 'waiting' ORDER BY created_at LIMIT 1", [current.appointment.service_id]);
    if (waiting.rowCount) {
      await enqueue(client, current.appointment.id, "waitlist_available", `${current.appointment.id}:waitlist`, {
        channel: waiting.rows[0].contact_email ? "email" : "none",
        waitlistId: waiting.rows[0].id,
      });
    }
    await client.query("COMMIT");
    return getByToken(pool, token);
  } catch (error) {
    try { await client.query("ROLLBACK"); } catch { /* already aborted */ }
    throw error;
  } finally {
    client.release();
  }
}

export async function rescheduleByToken(pool, { token, date, start, authSecret, now = new Date() }) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const current = await getByToken(client, token);
    if (!current.ok || current.appointment.status !== "confirmed") {
      await client.query("ROLLBACK");
      return current.ok ? { ok: false, error: "unavailable", message: "Ce rendez-vous ne peut plus être déplacé." } : current;
    }
    if (new Date(current.appointment.starts_at).toISOString() === new Date(start).toISOString()) {
      await client.query("COMMIT");
      return current;
    }
    await client.query("SELECT id FROM resources WHERE id = $1 FOR UPDATE", [current.appointment.resource_id]);
    const offered = await listSlots(client, { serviceId: current.appointment.service_id, date, now, resourceId: current.appointment.resource_id, ignoreAppointmentId: current.appointment.id });
    const chosen = offered.ok ? offered.slots.find((slot) => slot.start.toISOString() === new Date(start).toISOString()) : null;
    if (!chosen) {
      await client.query("ROLLBACK");
      return { ok: false, error: "unavailable", message: "Ce créneau n'est pas disponible." };
    }
    const service = await loadService(client, current.appointment.service_id);
    const occupiedStart = new Date(chosen.start.getTime() - service.buffer_before * 60_000);
    const occupiedEnd = new Date(chosen.end.getTime() + service.buffer_after * 60_000);
    await client.query(
      "UPDATE appointments SET starts_at = $2, ends_at = $3, occupied = tstzrange($4, $5, '[)') WHERE id = $1",
      [current.appointment.id, chosen.start, chosen.end, occupiedStart, occupiedEnd],
    );
    await client.query("UPDATE appointment_tokens SET expires_at = $2 WHERE token_hash = $1", [hashToken(token), new Date(chosen.end.getTime() + TOKEN_TTL_MS)]);
    await enqueue(client, current.appointment.id, "reschedule", `${current.appointment.id}:reschedule:${chosen.start.toISOString()}`, { channel: current.appointment.contact_email ? "email" : "none", startsAt: chosen.start.toISOString() });
    await enqueueReminder(client, current.appointment, current.appointment.contact_email, chosen.start, now);
    await client.query("COMMIT");
    return getByToken(pool, token);
  } catch (error) {
    try { await client.query("ROLLBACK"); } catch { /* already aborted */ }
    if (error.code === "23P01") return { ok: false, error: "conflict", message: "Ce créneau vient d'être pris." };
    throw error;
  } finally {
    client.release();
  }
}

export async function joinWaitlist(pool, input) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const name = normalizeName(input.contactName);
    const phone = normalizePhone(input.contactPhone);
    const settings = await loadSettings(client);
    const email = normalizeEmail(input.contactEmail, false);
    const service = await loadService(client, input.serviceId);
    if (!service?.active || !name || !phone || email === null) {
      await client.query("ROLLBACK");
      return { ok: false, error: "validation", message: "Vérifiez le nom et le téléphone." };
    }
    const inserted = await client.query(
      "INSERT INTO waitlist_entries (service_id, resource_id, contact_name, contact_phone, contact_email) VALUES ($1, $2, $3, $4, $5) RETURNING id",
      [input.serviceId, input.resourceId || SEEDED_RESOURCE_ID, name, phone, email || null],
    );
    await enqueue(client, null, "waitlist_joined", `waitlist:${inserted.rows[0].id}`, { channel: email ? "email" : "none", waitlistId: inserted.rows[0].id });
    await client.query("COMMIT");
    return { ok: true, id: inserted.rows[0].id, settings };
  } catch (error) {
    try { await client.query("ROLLBACK"); } catch { /* already aborted */ }
    throw error;
  } finally {
    client.release();
  }
}

export async function cancelByAdmin(pool, { appointmentId, adminId }) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const found = await client.query("SELECT id, service_id, resource_id, contact_email, status FROM appointments WHERE id = $1 FOR UPDATE", [appointmentId]);
    if (!found.rowCount || found.rows[0].status !== "confirmed") {
      await client.query("ROLLBACK");
      return { ok: false };
    }
    await client.query("UPDATE appointments SET status = 'cancelled' WHERE id = $1", [appointmentId]);
    await enqueue(client, appointmentId, "cancellation", `${appointmentId}:cancellation:admin`, { channel: found.rows[0].contact_email ? "email" : "none" });
    await enqueue(client, appointmentId, "practitioner_cancellation", `${appointmentId}:practitioner:cancellation:admin`, { channel: "email" });
    await writeAudit(client, { adminId, action: "appointment_cancelled", metadata: { reason: "admin" } });
    await client.query("COMMIT");
    return { ok: true };
  } catch (error) {
    try { await client.query("ROLLBACK"); } catch { /* already aborted */ }
    throw error;
  } finally {
    client.release();
  }
}

export function renderIcs(appointment, location) {
  const stamp = (date) => new Date(date).toISOString().replace(/[-:]/g, "").replace(".000", "");
  const text = (value) => String(value).replace(/([,;\\])/g, "\\$1");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Maic Steinmann//Reservation//FR",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${appointment.id}@reservation.local`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(appointment.starts_at)}`,
    `DTEND:${stamp(appointment.ends_at)}`,
    `SUMMARY:${text(appointment.service_name || "Séance de Shiatsu")}`,
    `DESCRIPTION:${text(formatZurich(new Date(appointment.starts_at)).spoken)}`,
    location ? `LOCATION:${text(location)}` : "",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].filter(Boolean).join("\r\n");
}

export async function saveService(client, input) {
  const duration = Number(input.duration_minutes);
  const price = Number(input.price_cents);
  const before = Number(input.buffer_before);
  const after = Number(input.buffer_after);
  if (!Number.isInteger(duration) || duration < 5 || duration > 480) return { ok: false };
  if (!Number.isInteger(price) || price < 0 || price > 100_000_00) return { ok: false };
  if (![before, after].every((value) => Number.isInteger(value) && value >= 0 && value <= 120)) return { ok: false };
  const name = normalizeName(input.name);
  if (!name) return { ok: false };
  if (input.id) {
    await client.query(
      "UPDATE services SET name = $2, duration_minutes = $3, price_cents = $4, buffer_before = $5, buffer_after = $6, active = $7, needs_confirmation = $8 WHERE id = $1",
      [input.id, name, duration, price, before, after, Boolean(input.active), Boolean(input.needs_confirmation)],
    );
    return { ok: true, id: input.id };
  }
  const inserted = await client.query(
    "INSERT INTO services (name, duration_minutes, price_cents, buffer_before, buffer_after, active, needs_confirmation) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id",
    [name, duration, price, before, after, Boolean(input.active), Boolean(input.needs_confirmation)],
  );
  return { ok: true, id: inserted.rows[0].id };
}

export async function saveSettings(client, input) {
  const lead = Number(input.min_lead_minutes);
  const horizon = Number(input.max_horizon_days);
  if (!Number.isInteger(lead) || lead < 0 || lead > 10080) return { ok: false };
  if (!Number.isInteger(horizon) || horizon < 1 || horizon > 365) return { ok: false };
  const location = String(input.location_label || "").trim().slice(0, 200);
  const rawRetention = input.retention_days;
  let retention = null;
  if (rawRetention !== "" && rawRetention !== undefined && rawRetention !== null) {
    retention = Number(rawRetention);
    if (!Number.isInteger(retention) || retention < 1 || retention > 3650) return { ok: false };
  }
  await client.query(
    "UPDATE booking_settings SET min_lead_minutes = $1, max_horizon_days = $2, email_required = $3, location_label = $4, retention_days = $5, updated_at = now() WHERE id = true",
    [lead, horizon, Boolean(input.email_required), location, retention],
  );
  return { ok: true };
}

export async function addWeeklyHours(client, { resourceId, weekday, opens, closes }) {
  const day = Number(weekday);
  if (!Number.isInteger(day) || day < 1 || day > 7) return { ok: false };
  if (!/^\d{2}:\d{2}$/.test(opens) || !/^\d{2}:\d{2}$/.test(closes) || opens >= closes) return { ok: false };
  await client.query(
    "INSERT INTO weekly_hours (resource_id, weekday, opens_at, closes_at) VALUES ($1, $2, $3, $4)",
    [resourceId, day, opens, closes],
  );
  return { ok: true };
}

export async function deleteWeeklyHours(client, id) {
  await client.query("DELETE FROM weekly_hours WHERE id = $1", [id]);
}

export async function addException(client, { resourceId, kind, start, end }) {
  if (!["vacation", "pause", "closure"].includes(kind)) return { ok: false, message: "Type d'exception inconnu." };
  if (!(start instanceof Date) || !(end instanceof Date) || !(start < end)) return { ok: false, message: "L'intervalle est invalide." };
  await client.query(
    "INSERT INTO schedule_exceptions (resource_id, blocked, kind) VALUES ($1, tstzrange($2, $3, '[)'), $4)",
    [resourceId, start, end, kind],
  );
  return { ok: true };
}

export async function deleteException(client, id) {
  await client.query("DELETE FROM schedule_exceptions WHERE id = $1", [id]);
}

export function newIdempotencyKey() {
  return randomUUID();
}
