import nodemailer from "nodemailer";
import { formatChf, renderIcs } from "./booking.mjs";
import { decryptString } from "./secret-box.mjs";
import { formatZurich } from "./zurich-time.mjs";

export const MAX_ATTEMPTS = 5;

export function backoffDelayMs(attempts) {
  if (!Number.isInteger(attempts) || attempts < 1 || attempts >= MAX_ATTEMPTS) return null;
  return 2 ** (attempts - 1) * 60_000;
}

export function createSmtpTransport(env = process.env) {
  if (!env.SMTP_HOST) return null;
  const port = Number(env.SMTP_PORT || 1025);
  const auth = env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASSWORD || "" } : undefined;
  return nodemailer.createTransport({
    host: env.SMTP_HOST,
    port,
    secure: env.SMTP_SECURE === "1",
    auth,
  });
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function layout(title, paragraphs, link) {
  const body = paragraphs.map((paragraph) => `<p style="margin:0 0 16px;">${paragraph}</p>`).join("");
  const action = link ? `<p style="margin:24px 0 0;"><a href="${escapeHtml(link.href)}" style="color:#354638;">${escapeHtml(link.label)}</a></p>` : "";
  return `<!DOCTYPE html><html lang="fr"><body style="margin:0;background:#f5f1e8;color:#252923;font-family:Georgia,serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f1e8;"><tr><td align="center">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;padding:40px 28px;">
<tr><td style="font-size:14px;letter-spacing:0.12em;text-transform:uppercase;color:#354638;">Maïc Steinmann</td></tr>
<tr><td style="padding-top:18px;font-size:32px;line-height:1.15;font-weight:normal;">${escapeHtml(title)}</td></tr>
<tr><td style="padding-top:22px;font-family:'Segoe UI',sans-serif;font-size:16px;line-height:1.6;">${body}${action}
<p style="margin:28px 0 0;color:#354638;">En Condémine 17, 1315 La Sarraz<br>078 853 86 78</p>
</td></tr></table></td></tr></table></body></html>`;
}

export function renderMail(kind, data) {
  const lines = [];
  let subject = "Cabinet de Shiatsu";
  let heading = subject;
  const link = data.manageUrl ? { href: data.manageUrl, label: "Gérer le rendez-vous" } : data.bookUrl ? { href: data.bookUrl, label: "Voir les créneaux" } : null;
  if (kind === "confirmation") {
    subject = "Votre séance est réservée";
    heading = "Votre séance est réservée";
    lines.push(`${data.name}, votre rendez-vous est enregistré.`, `${data.serviceName}, le ${data.when}.`, `${data.price}. ${data.location}.`, "Le fichier joint s’ouvre dans un agenda.");
  } else if (kind === "reschedule") {
    subject = "Votre séance a été déplacée";
    heading = "Votre séance a été déplacée";
    lines.push(`${data.name}, le rendez-vous est maintenant le ${data.when}.`, `${data.serviceName}. ${data.location}.`);
  } else if (kind === "cancellation") {
    subject = "Votre séance est annulée";
    heading = "Votre séance est annulée";
    lines.push(`${data.name}, le rendez-vous du ${data.when} est annulé.`, data.location);
  } else if (kind === "reminder") {
    subject = "Rappel : votre séance est demain";
    heading = "Votre séance approche";
    lines.push(`${data.name}, rappel pour le ${data.when}.`, `${data.serviceName}. ${data.location}.`);
  } else if (kind === "waitlist_available") {
    subject = "Une place s’est libérée";
    heading = "Une place s’est libérée";
    lines.push(`${data.name}, un créneau s’est libéré pour ${data.serviceName}.`, "Vous pouvez réserver depuis le site.");
  } else if (kind === "waitlist_joined") {
    subject = "Vous êtes sur la liste d’attente";
    heading = "Vous êtes sur la liste d’attente";
    lines.push(`${data.name}, votre demande est notée.`, "Aucun créneau n’est réservé pour le moment.");
  } else if (kind === "practitioner") {
    subject = "Nouvelle réservation";
    heading = "Nouvelle réservation";
    lines.push(`${data.name}`, data.phone || "", data.email || "", `${data.serviceName}, le ${data.when}.`);
  } else if (kind === "practitioner_cancellation") {
    subject = "Annulation d’une réservation";
    heading = "Annulation";
    lines.push(`${data.name}`, data.phone || "", `${data.serviceName}, le ${data.when}.`);
  }
  const text = [heading, "", ...lines.filter(Boolean), "", "En Condémine 17, 1315 La Sarraz", "078 853 86 78"].join("\n");
  const html = layout(heading, lines.filter(Boolean).map((line) => escapeHtml(line)), link);
  const attachments = data.ics ? [{ filename: "rendez-vous.ics", content: data.ics, contentType: "text/calendar; charset=utf-8; method=PUBLISH" }] : undefined;
  return { to: data.to, subject, text, html, attachments };
}

async function loadAppointment(client, id) {
  const result = await client.query(
    `SELECT a.id, a.starts_at, a.ends_at, a.status, a.contact_name, a.contact_phone, a.contact_email,
            s.name AS service_name, s.price_cents, b.location_label, t.token_encrypted
     FROM appointments a
     JOIN services s ON s.id = a.service_id
     CROSS JOIN booking_settings b
     LEFT JOIN appointment_tokens t ON t.appointment_id = a.id
     WHERE a.id = $1`,
    [id],
  );
  return result.rows[0] || null;
}

function manageUrl(origin, token) {
  if (!token) return "";
  return `${String(origin).replace(/\/$/, "")}/rendez-vous/${token}`;
}

function contextFrom(row, origin, authSecret) {
  const when = formatZurich(new Date(row.starts_at)).spoken;
  let token = "";
  if (row.token_encrypted && authSecret) {
    try { token = decryptString(row.token_encrypted, authSecret); } catch { token = ""; }
  }
  return {
    name: row.contact_name,
    phone: row.contact_phone || "",
    email: row.contact_email || "",
    when,
    serviceName: row.service_name,
    price: formatChf(row.price_cents),
    location: row.location_label || "En Condémine 17, 1315 La Sarraz",
    manageUrl: manageUrl(origin, token),
    bookUrl: `${String(origin).replace(/\/$/, "")}/reserver`,
    ics: renderIcs(row, row.location_label || "En Condémine 17, 1315 La Sarraz"),
  };
}

async function prepare(client, row, options) {
  const payload = row.payload || {};
  if (payload.channel === "none") return { skip: true, reason: "sans adresse" };
  if (row.kind === "practitioner" || row.kind === "practitioner_cancellation") {
    if (!options.practitionerEmail) return { skip: true, reason: "PRACTITIONER_EMAIL non configuré" };
    const appointment = row.appointment_id ? await loadAppointment(client, row.appointment_id) : null;
    if (!appointment) return { skip: true, reason: "rendez-vous introuvable" };
    const data = contextFrom(appointment, options.siteOrigin, options.authSecret);
    return { message: renderMail(row.kind, { ...data, to: options.practitionerEmail, manageUrl: "", ics: undefined }) };
  }
  if (row.kind === "waitlist_available" || row.kind === "waitlist_joined") {
    const entry = await client.query("SELECT contact_name, contact_email, service_id FROM waitlist_entries WHERE id = $1", [payload.waitlistId]);
    const person = entry.rows[0];
    if (!person?.contact_email && !payload.to) return { skip: true, reason: "sans adresse" };
    const service = person ? await client.query("SELECT name FROM services WHERE id = $1", [person.service_id]) : { rows: [] };
    const data = {
      to: payload.to || person.contact_email,
      name: person?.contact_name || "",
      serviceName: service.rows[0]?.name || "Séance de Shiatsu",
      bookUrl: `${String(options.siteOrigin).replace(/\/$/, "")}/reserver`,
    };
    return { message: renderMail(row.kind, data) };
  }
  const appointment = await loadAppointment(client, row.appointment_id);
  if (!appointment) return { skip: true, reason: "rendez-vous introuvable" };
  if (row.kind === "reminder") {
    const current = new Date(appointment.starts_at).toISOString();
    if (appointment.status !== "confirmed" || (payload.startsAt && payload.startsAt !== current)) {
      return { skip: true, reason: "rappel périmé" };
    }
  }
  const recipient = payload.to || appointment.contact_email;
  if (!recipient) return { skip: true, reason: "sans adresse" };
  const data = contextFrom(appointment, options.siteOrigin, options.authSecret);
  const withIcs = row.kind === "confirmation" || row.kind === "reschedule";
  return { message: renderMail(row.kind, { ...data, to: recipient, ics: withIcs ? data.ics : undefined, manageUrl: row.kind === "cancellation" ? "" : data.manageUrl }) };
}

export async function processOutbox(pool, options = {}) {
  const now = options.now || new Date();
  const transport = options.transport === undefined ? createSmtpTransport(options.env || process.env) : options.transport;
  if (!transport) {
    console.error(JSON.stringify({ event: "mail_skipped", reason: "SMTP_HOST absent" }));
    return [];
  }
  let practitionerEmail = options.practitionerEmail ?? process.env.PRACTITIONER_EMAIL ?? "";
  if (!practitionerEmail) {
    try {
      const stored = await pool.query("SELECT practitioner_email FROM booking_settings WHERE id = true");
      practitionerEmail = stored.rows[0]?.practitioner_email || "";
    } catch {
      practitionerEmail = "";
    }
  }
  const settings = {
    practitionerEmail,
    from: options.from ?? process.env.SMTP_FROM ?? "cabinet@localhost",
    siteOrigin: options.siteOrigin ?? process.env.SITE_ORIGIN ?? "http://127.0.0.1:8080",
    authSecret: options.authSecret ?? process.env.AUTH_SECRET,
  };
  const sent = [];
  for (let index = 0; index < (options.limit ?? 20); index += 1) {
    const client = await pool.connect();
    let row;
    let decision;
    try {
      await client.query("BEGIN");
      const claimed = await client.query(
        `UPDATE notification_outbox SET attempts = attempts + 1
         WHERE id = (
           SELECT id FROM notification_outbox
           WHERE sent_at IS NULL AND run_at <= $1 AND attempts < $2
           ORDER BY run_at, id
           FOR UPDATE SKIP LOCKED
           LIMIT 1
         )
         RETURNING id, appointment_id, kind, attempts, payload`,
        [now, MAX_ATTEMPTS],
      );
      row = claimed.rows[0];
      if (!row) {
        await client.query("COMMIT");
        break;
      }
      decision = await prepare(client, row, settings);
      if (decision.skip) {
        await client.query("UPDATE notification_outbox SET sent_at = $2, last_error = $3 WHERE id = $1", [row.id, now, decision.reason]);
        await client.query("COMMIT");
        continue;
      }
      await client.query("COMMIT");
    } catch (error) {
      try { await client.query("ROLLBACK"); } catch { /* already aborted */ }
      throw error;
    } finally {
      client.release();
    }
    try {
      const info = await transport.sendMail({ from: settings.from, ...decision.message });
      await pool.query("UPDATE notification_outbox SET sent_at = $2, last_error = NULL WHERE id = $1 AND sent_at IS NULL", [row.id, now]);
      sent.push({ id: row.id, kind: row.kind, messageId: info?.messageId || "" });
    } catch (error) {
      const message = String(error?.message || error).slice(0, 500);
      console.error(JSON.stringify({ event: "mail_failed", id: row.id, kind: row.kind, attempts: row.attempts, error: message }));
      const delay = backoffDelayMs(row.attempts);
      if (delay === null) {
        await pool.query("UPDATE notification_outbox SET last_error = $2 WHERE id = $1", [row.id, message]);
      } else {
        await pool.query("UPDATE notification_outbox SET last_error = $2, run_at = $3 WHERE id = $1", [row.id, message, new Date(now.getTime() + delay)]);
      }
    }
  }
  return sent;
}
