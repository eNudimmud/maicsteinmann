import { readCookie, clientIp, newCsrfToken, originAllowed, tokensMatch } from "./csrf.mjs";
import { CSRF_COOKIE, SESSION_COOKIE, csrfCookie } from "./cookies.mjs";
import { findSession } from "./admin-session.mjs";
import { writeAudit } from "./audit.mjs";
import { bookingKeys, clearFailures, rateLimited, recordFailure } from "./rate-limit.mjs";
import { adminShell, escapeHtml, page, siteHref } from "./html.mjs";
import { formatZurich, zurichLocalToUtc } from "./zurich-time.mjs";
import {
  SEEDED_RESOURCE_ID,
  addException,
  addWeeklyHours,
  book,
  cancelByAdmin,
  cancelByToken,
  deleteException,
  deleteWeeklyHours,
  formatChf,
  getByToken,
  joinWaitlist,
  listActiveServices,
  listSlots,
  newIdempotencyKey,
  renderIcs,
  rescheduleByToken,
  saveService,
  saveSettings,
} from "./booking.mjs";

const CSP = "default-src 'none'; style-src 'unsafe-inline'; font-src 'self'; img-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'";
const DAYS = ["", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];

function html(body, { status = 200, cookies = [] } = {}) {
  const headers = new Headers();
  headers.set("content-type", "text/html; charset=utf-8");
  headers.set("cache-control", "no-store");
  headers.set("content-security-policy", CSP);
  headers.set("x-content-type-options", "nosniff");
  headers.set("referrer-policy", "same-origin");
  for (const cookie of cookies) headers.append("set-cookie", cookie);
  return new Response(body, { status, headers });
}

function redirect(location, cookies = []) {
  const headers = new Headers({ location, "cache-control": "no-store" });
  for (const cookie of cookies) headers.append("set-cookie", cookie);
  return new Response(null, { status: 303, headers });
}

function centsFromFrancs(value) {
  const text = String(value || "").trim().replace(",", ".");
  if (!/^\d{1,5}(\.\d{1,2})?$/.test(text)) return null;
  return Math.round(Number(text) * 100);
}

function localDateTime(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(String(value || ""));
  if (!match) return { ok: false };
  return zurichLocalToUtc(Number(match[1]), Number(match[2]), Number(match[3]), Number(match[4]), Number(match[5]));
}

export function createBookingHttp(pool, options) {
  const secure = Boolean(options.secureCookies);
  const now = options.now || (() => new Date());

  function issueCsrf() {
    const token = newCsrfToken();
    return { token, cookie: csrfCookie(token, { secure }) };
  }

  async function posted(request) {
    try {
      return await request.formData();
    } catch {
      return null;
    }
  }

  function accepted(request, form) {
    return Boolean(form) && originAllowed(request, options.siteOrigin) && tokensMatch(readCookie(request, CSRF_COOKIE), String(form.get("csrf") || ""));
  }

  async function guardAdmin(request) {
    const client = await pool.connect();
    try {
      const session = await findSession(client, readCookie(request, SESSION_COOKIE));
      if (!session || session.state !== "active") return null;
      return session;
    } finally {
      client.release();
    }
  }

  async function servicesGet() {
    const client = await pool.connect();
    try {
      const services = await listActiveServices(client);
      const items = services.map((service) => `<li class="card"><a href="${siteHref(`/reserver/${service.id}`)}">${escapeHtml(service.name)}</a><p>${service.duration_minutes} min — ${escapeHtml(formatChf(service.price_cents))}</p></li>`).join("");
      const place = services[0]?.location_label ? `<p>Lieu : ${escapeHtml(services[0].location_label)}</p>` : "";
      return html(page({
        title: "Réserver",
        publicNav: true,
        canonical: "/reserver",
        body: `<figure class="booking-band"><picture><source type="image/avif" srcset="/media/cabinet-panorama-640.avif 640w, /media/cabinet-panorama-1080.avif 1080w, /media/cabinet-panorama-1600.avif 1600w, /media/cabinet-panorama-2400.avif 2400w, /media/cabinet-panorama-2880.avif 2880w" sizes="100vw"><img src="/media/cabinet-panorama-1600.webp" srcset="/media/cabinet-panorama-640.webp 640w, /media/cabinet-panorama-1080.webp 1080w, /media/cabinet-panorama-1600.webp 1600w, /media/cabinet-panorama-2400.webp 2400w, /media/cabinet-panorama-2880.webp 2880w" sizes="100vw" alt="Le cabinet : futon, fenêtres et paravent en bois." width="4000" height="1304"></picture></figure><div class="wrap section"><p class="kicker">Réservation</p><h1>Réserver une séance</h1><p class="measure">Choisissez une séance, puis un jour et un horaire.</p>${place}<ul class="service-list">${items || "<li>Aucune prestation n'est ouverte.</li>"}</ul></div>`,
      }));
    } finally {
      client.release();
    }
  }

  async function serviceGet(request, serviceId) {
    const url = new URL(request.url);
    const date = url.searchParams.get("date") || "";
    const { token, cookie } = issueCsrf();
    const client = await pool.connect();
    try {
      const offered = date ? await listSlots(client, { serviceId, date, now: now(), resourceId: SEEDED_RESOURCE_ID }) : null;
      const services = await listActiveServices(client);
      const service = services.find((item) => item.id === serviceId);
      const settings = await client.query("SELECT email_required FROM booking_settings WHERE id = true");
      const emailRequired = settings.rows[0]?.email_required === true;
      if (!service) return html(page({ title: "Prestation", publicNav: true, body: "<h1>Prestation introuvable</h1>" }), { status: 404 });
      const notice = "";
      const slots = offered?.ok ? offered.slots.map((slot) => `<label><input type="radio" name="start" value="${slot.start.toISOString()}" required> ${slot.label}</label>`).join("") : "";
      const slotBlock = !date ? "" : offered?.hoursConfigured === false ? "<p>Les horaires ne sont pas encore définis.</p>" : slots ? `<fieldset><legend>Créneaux le ${escapeHtml(date)}</legend>${slots}</fieldset>` : "<p>Aucun créneau ce jour-là.</p>";
      const bookingForm = slots ? `<form method="post" action="${siteHref(`/reserver/${service.id}`)}">
<input type="hidden" name="csrf" value="${token}">
<input type="hidden" name="date" value="${escapeHtml(date)}">
<input type="hidden" name="idempotency" value="${newIdempotencyKey()}">
${slotBlock}
<label for="name">Nom</label>
<input id="name" name="name" autocomplete="name" required>
<label for="phone">Téléphone</label>
<input id="phone" name="phone" type="tel" autocomplete="tel" required>
<label for="email">E-mail${emailRequired ? "" : " (facultatif)"}</label>
<input id="email" name="email" type="email" autocomplete="email"${emailRequired ? " required" : ""}>
<button type="submit">Confirmer la réservation</button>
</form>` : slotBlock;
      const error = url.searchParams.get("erreur") === "1" ? "<p role=\"alert\">La réservation n'a pas pu être enregistrée. Choisissez un autre créneau ou vérifiez les champs.</p>" : "";
      const booked = url.searchParams.get("liste") === "1" ? "<p role=\"status\">Vous êtes sur la liste d'attente.</p>" : "";
      return html(page({
        title: service.name,
        publicNav: true,
        body: `<div class="wrap section"><p class="kicker">Réservation</p><h1>${escapeHtml(service.name)}</h1>
${notice}
<p>${service.duration_minutes} min — ${escapeHtml(formatChf(service.price_cents))}</p>
<p>${escapeHtml(service.location_label || "")}</p>
${error}${booked}
<form method="get">
<label for="date">Date</label>
<input id="date" name="date" type="date" value="${escapeHtml(date)}" required>
<button type="submit">Voir les créneaux</button>
</form>
${bookingForm}
<h2>Liste d'attente</h2>
<form method="post" action="${siteHref(`/reserver/${service.id}`)}">
<input type="hidden" name="csrf" value="${token}">
<input type="hidden" name="action" value="waitlist">
<label for="wait-name">Nom</label>
<input id="wait-name" name="name" autocomplete="name" required>
<label for="wait-phone">Téléphone</label>
<input id="wait-phone" name="phone" type="tel" autocomplete="tel" required>
<label for="wait-email">E-mail (facultatif)</label>
<input id="wait-email" name="email" type="email" autocomplete="email">
<button type="submit">Rejoindre la liste d'attente</button>
</form></div>`,
      }), { cookies: [cookie] });
    } finally {
      client.release();
    }
  }

  async function servicePost(request, serviceId) {
    const form = await posted(request);
    if (!accepted(request, form)) return redirect(`/reserver/${serviceId}?erreur=1`);
    const ip = clientIp(request, options.trustProxy);
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      if (await rateLimited(client, bookingKeys(ip))) {
        await client.query("COMMIT");
        return redirect(`/reserver/${serviceId}?erreur=1`);
      }
      await recordFailure(client, bookingKeys(ip));
      await client.query("COMMIT");
    } finally {
      client.release();
    }
    if (form.get("action") === "waitlist") {
      const joined = await joinWaitlist(pool, {
        serviceId,
        resourceId: SEEDED_RESOURCE_ID,
        contactName: form.get("name"),
        contactPhone: form.get("phone"),
        contactEmail: form.get("email"),
      });
      return redirect(joined.ok ? `/reserver/${serviceId}?liste=1` : `/reserver/${serviceId}?erreur=1`);
    }
    const result = await book(pool, {
      serviceId,
      resourceId: SEEDED_RESOURCE_ID,
      date: String(form.get("date") || ""),
      start: String(form.get("start") || ""),
      contactName: form.get("name"),
      contactPhone: form.get("phone"),
      contactEmail: form.get("email"),
      idempotencyKey: String(form.get("idempotency") || ""),
      authSecret: options.authSecret,
      now: now(),
    });
    if (!result.ok) return redirect(`/reserver/${serviceId}?date=${encodeURIComponent(String(form.get("date") || ""))}&erreur=1`);
    const limiter = await pool.connect();
    try {
      await limiter.query("BEGIN");
      await clearFailures(limiter, bookingKeys(ip));
      await limiter.query("COMMIT");
    } finally {
      limiter.release();
    }
    return redirect(`/rendez-vous/${result.token}?cree=1`);
  }

  async function manageGet(request, token) {
    const client = await pool.connect();
    try {
      const current = await getByToken(client, token);
      if (!current.ok) {
        const title = current.error === "expired" ? "Lien expiré" : "Lien inconnu";
        return html(page({ title, publicNav: true, body: `<h1>${title}</h1><p><a href="${siteHref("/reserver")}">Retour à la réservation</a></p>` }), { status: current.error === "expired" ? 410 : 404 });
      }
      const { token: csrf, cookie } = issueCsrf();
      const when = formatZurich(new Date(current.appointment.starts_at));
      const url = new URL(request.url);
      const date = url.searchParams.get("date") || when.date;
      const offered = await listSlots(client, {
        serviceId: current.appointment.service_id,
        date,
        now: now(),
        resourceId: current.appointment.resource_id,
        ignoreAppointmentId: current.appointment.id,
      });
      const slots = offered.ok ? offered.slots.map((slot) => `<label><input type="radio" name="start" value="${slot.start.toISOString()}" required> ${slot.label}</label>`).join("") : "";
      const created = url.searchParams.get("cree") === "1" ? "<p role=\"status\">La réservation est enregistrée.</p>" : "";
      const alert = url.searchParams.get("erreur") === "1" ? "<p role=\"alert\">Le rendez-vous n'a pas pu être modifié.</p>" : "";
      const cancelled = current.appointment.status === "cancelled";
      return html(page({
        title: "Votre rendez-vous",
        publicNav: true,
        body: `<div class="wrap section"><h1>Votre rendez-vous</h1>
${created}${alert}
<p>${escapeHtml(current.appointment.service_name)} — ${escapeHtml(when.spoken)}</p>
<p>${escapeHtml(current.appointment.contact_name)} — ${escapeHtml(current.appointment.contact_phone)}</p>
<p>${escapeHtml(formatChf(current.appointment.price_cents))}</p>
${current.settings.location_label ? `<p>${escapeHtml(current.settings.location_label)}</p>` : ""}
<p>État : ${cancelled ? "annulé" : "confirmé"}</p>
<p><a href="${siteHref(`/rendez-vous/${token}/agenda`)}">Ajouter au calendrier</a></p>
${cancelled ? "" : `<form method="post" action="${siteHref(`/rendez-vous/${token}`)}">
<input type="hidden" name="csrf" value="${csrf}">
<input type="hidden" name="action" value="cancel">
<button type="submit">Annuler le rendez-vous</button>
</form>
<h2>Déplacer</h2>
<form method="get">
<label for="date">Nouvelle date</label>
<input id="date" name="date" type="date" value="${escapeHtml(date)}" required>
<button type="submit">Voir les créneaux</button>
</form>
<form method="post" action="${siteHref(`/rendez-vous/${token}`)}">
<input type="hidden" name="csrf" value="${csrf}">
<input type="hidden" name="action" value="reschedule">
<input type="hidden" name="date" value="${escapeHtml(date)}">
${slots ? `<fieldset><legend>Créneaux</legend>${slots}</fieldset><button type="submit">Déplacer le rendez-vous</button>` : "<p>Aucun autre créneau ce jour-là.</p>"}
</form>`}</div>`,
      }), { cookies: [cookie] });
    } finally {
      client.release();
    }
  }

  async function managePost(request, token) {
    const form = await posted(request);
    if (!accepted(request, form)) return redirect(`/rendez-vous/${token}?erreur=1`);
    if (form.get("action") === "cancel") {
      const result = await cancelByToken(pool, token, options.authSecret);
      return result.ok ? redirect(`/rendez-vous/${token}`) : redirect(`/rendez-vous/${token}?erreur=1`);
    }
    const result = await rescheduleByToken(pool, {
      token,
      date: String(form.get("date") || ""),
      start: String(form.get("start") || ""),
      authSecret: options.authSecret,
      now: now(),
    });
    return result.ok ? redirect(`/rendez-vous/${token}`) : redirect(`/rendez-vous/${token}?erreur=1`);
  }

  async function icsGet(token) {
    const client = await pool.connect();
    try {
      const current = await getByToken(client, token);
      if (!current.ok || current.appointment.status === "cancelled") return new Response("Introuvable", { status: 404 });
      return new Response(renderIcs(current.appointment, current.settings.location_label), {
        headers: { "content-type": "text/calendar; charset=utf-8", "content-disposition": "inline; filename=\"rendez-vous.ics\"", "cache-control": "no-store" },
      });
    } finally {
      client.release();
    }
  }

  async function adminServices(request) {
    const session = await guardAdmin(request);
    if (!session) return redirect("/admin/connexion");
    const form = request.method === "POST" ? await posted(request) : null;
    if (request.method === "POST" && !accepted(request, form)) return redirect("/admin/prestations?erreur=1");
    const client = await pool.connect();
    try {
      if (request.method === "POST") {
        const price = centsFromFrancs(form.get("price"));
        if (price === null) return redirect("/admin/prestations?erreur=1");
        const saved = await saveService(client, {
          id: String(form.get("id") || "") || null,
          name: form.get("name"),
          duration_minutes: Number(form.get("duration")),
          price_cents: price,
          buffer_before: Number(form.get("buffer_before")),
          buffer_after: Number(form.get("buffer_after")),
          active: form.get("active") === "1",
          needs_confirmation: form.get("needs_confirmation") === "1",
        });
        if (!saved.ok) return redirect("/admin/prestations?erreur=1");
        await writeAudit(client, { adminId: session.id, action: "service_updated" });
      }
      const { token, cookie } = issueCsrf();
      const rows = await client.query("SELECT id, name, duration_minutes, price_cents, buffer_before, buffer_after, active, needs_confirmation FROM services ORDER BY name");
      const forms = rows.rows.map((service) => `<form method="post">
<input type="hidden" name="csrf" value="${token}">
<input type="hidden" name="id" value="${service.id}">
<p><label>Nom <input name="name" value="${escapeHtml(service.name)}" required></label></p>
<p><label>Durée (minutes) <input name="duration" type="number" min="5" max="480" value="${service.duration_minutes}" required></label></p>
<p><label>Prix (CHF) <input name="price" inputmode="decimal" value="${(service.price_cents / 100).toFixed(2)}" required></label></p>
<p><label>Battement avant <input name="buffer_before" type="number" min="0" max="120" value="${service.buffer_before}" required></label></p>
<p><label>Battement après <input name="buffer_after" type="number" min="0" max="120" value="${service.buffer_after}" required></label></p>
<p><label><input type="checkbox" name="active" value="1"${service.active ? " checked" : ""}> Active</label></p>
<p><label><input type="checkbox" name="needs_confirmation" value="1"${service.needs_confirmation ? " checked" : ""}> Durée et tarif à confirmer par le client</label></p>
<button type="submit">Enregistrer</button>
</form>`).join("");
      return html(page({
        title: "Prestations",
        body: `<h1>Prestations</h1><p><a href="/admin">Retour</a></p>${forms}
<h2>Nouvelle prestation</h2>
<form method="post">
<input type="hidden" name="csrf" value="${token}">
<p><label>Nom <input name="name" required></label></p>
<p><label>Durée (minutes) <input name="duration" type="number" min="5" max="480" required></label></p>
<p><label>Prix (CHF) <input name="price" inputmode="decimal" required></label></p>
<p><label>Battement avant <input name="buffer_before" type="number" min="0" max="120" value="0" required></label></p>
<p><label>Battement après <input name="buffer_after" type="number" min="0" max="120" value="0" required></label></p>
<p><label><input type="checkbox" name="active" value="1"> Active</label></p>
<p><label><input type="checkbox" name="needs_confirmation" value="1"> Durée et tarif à confirmer par le client</label></p>
<button type="submit">Créer</button>
</form>`,
      }), { cookies: [cookie] });
    } finally {
      client.release();
    }
  }

  async function adminHours(request) {
    const session = await guardAdmin(request);
    if (!session) return redirect("/admin/connexion");
    const form = request.method === "POST" ? await posted(request) : null;
    if (request.method === "POST" && !accepted(request, form)) return redirect("/admin/horaires?erreur=1");
    const client = await pool.connect();
    try {
      if (request.method === "POST") {
        const action = String(form.get("action") || "");
        let saved = { ok: false };
        if (action === "settings") {
          saved = await saveSettings(client, {
            min_lead_minutes: Number(form.get("min_lead_minutes")),
            max_horizon_days: Number(form.get("max_horizon_days")),
            email_required: form.get("email_required") === "1",
            location_label: form.get("location_label"),
            retention_days: form.get("retention_days"),
          });
        } else if (action === "weekly") {
          saved = await addWeeklyHours(client, { resourceId: SEEDED_RESOURCE_ID, weekday: form.get("weekday"), opens: String(form.get("opens") || ""), closes: String(form.get("closes") || "") });
        } else if (action === "delete-weekly") {
          await deleteWeeklyHours(client, String(form.get("id") || ""));
          saved = { ok: true };
        } else if (action === "exception") {
          const start = localDateTime(form.get("start"));
          const end = localDateTime(form.get("end"));
          if (!start.ok || !end.ok) saved = { ok: false };
          else saved = await addException(client, { resourceId: SEEDED_RESOURCE_ID, kind: String(form.get("kind") || ""), start: start.utc, end: end.utc });
        } else if (action === "delete-exception") {
          await deleteException(client, String(form.get("id") || ""));
          saved = { ok: true };
        }
        if (!saved.ok) return redirect("/admin/horaires?erreur=1");
        await writeAudit(client, { adminId: session.id, action: "schedule_updated" });
      }
      const { token, cookie } = issueCsrf();
      const settings = (await client.query("SELECT min_lead_minutes, max_horizon_days, email_required, location_label, retention_days FROM booking_settings WHERE id = true")).rows[0];
      const hours = await client.query("SELECT id, weekday, opens_at::text, closes_at::text FROM weekly_hours WHERE resource_id = $1 ORDER BY weekday, opens_at", [SEEDED_RESOURCE_ID]);
      const exceptions = await client.query("SELECT id, kind, lower(blocked) AS start_at, upper(blocked) AS end_at FROM schedule_exceptions WHERE resource_id = $1 ORDER BY lower(blocked)", [SEEDED_RESOURCE_ID]);
      const hourItems = hours.rows.map((row) => `<li>${DAYS[row.weekday]} ${String(row.opens_at).slice(0, 5)}–${String(row.closes_at).slice(0, 5)} <form method="post"><input type="hidden" name="csrf" value="${token}"><input type="hidden" name="action" value="delete-weekly"><input type="hidden" name="id" value="${row.id}"><button type="submit">Retirer</button></form></li>`).join("");
      const exceptionItems = exceptions.rows.map((row) => `<li>${escapeHtml(row.kind)} ${formatZurich(new Date(row.start_at)).label} – ${formatZurich(new Date(row.end_at)).label} <form method="post"><input type="hidden" name="csrf" value="${token}"><input type="hidden" name="action" value="delete-exception"><input type="hidden" name="id" value="${row.id}"><button type="submit">Retirer</button></form></li>`).join("");
      const dayOptions = DAYS.slice(1).map((label, index) => `<option value="${index + 1}">${label}</option>`).join("");
      return html(page({
        title: "Horaires",
        body: `<h1>Horaires</h1><p><a href="/admin">Retour</a></p>
<p>Les heures sont celles de Zurich. Le délai minimal et l'horizon sont des valeurs techniques, à confirmer.</p>
<form method="post">
<input type="hidden" name="csrf" value="${token}">
<input type="hidden" name="action" value="settings">
<p><label>Délai minimal (minutes) <input name="min_lead_minutes" type="number" min="0" max="10080" value="${settings.min_lead_minutes}" required></label></p>
<p><label>Horizon (jours) <input name="max_horizon_days" type="number" min="1" max="365" value="${settings.max_horizon_days}" required></label></p>
<p><label>Lieu <input name="location_label" value="${escapeHtml(settings.location_label)}"></label></p>
<p><label><input type="checkbox" name="email_required" value="1"${settings.email_required ? " checked" : ""}> E-mail obligatoire</label></p>
<p><label>Conservation des rendez-vous passés (jours) <input name="retention_days" type="number" min="1" max="3650" value="${settings.retention_days ?? ""}"></label></p>
<button type="submit">Enregistrer les paramètres</button>
</form>
<h2>Semaine</h2><ul>${hourItems}</ul>
<form method="post">
<input type="hidden" name="csrf" value="${token}">
<input type="hidden" name="action" value="weekly">
<p><label>Jour <select name="weekday">${dayOptions}</select></label></p>
<p><label>Ouverture <input name="opens" type="time" required></label></p>
<p><label>Fermeture <input name="closes" type="time" required></label></p>
<button type="submit">Ajouter un horaire</button>
</form>
<h2>Vacances, pauses et fermetures</h2><ul>${exceptionItems}</ul>
<form method="post">
<input type="hidden" name="csrf" value="${token}">
<input type="hidden" name="action" value="exception">
<p><label>Type <select name="kind"><option value="vacation">Vacances</option><option value="pause">Pause</option><option value="closure">Fermeture</option></select></label></p>
<p><label>Début <input name="start" type="datetime-local" required></label></p>
<p><label>Fin <input name="end" type="datetime-local" required></label></p>
<button type="submit">Ajouter une exception</button>
</form>`,
      }), { cookies: [cookie] });
    } finally {
      client.release();
    }
  }

  async function adminAppointments(request) {
    const session = await guardAdmin(request);
    if (!session) return redirect("/admin/connexion");
    const form = request.method === "POST" ? await posted(request) : null;
    if (request.method === "POST") {
      if (!accepted(request, form)) return redirect("/admin/rendez-vous?erreur=1");
      await cancelByAdmin(pool, { appointmentId: String(form.get("id") || ""), adminId: session.id });
      return redirect("/admin/rendez-vous");
    }
    const { token, cookie } = issueCsrf();
    const client = await pool.connect();
    try {
      const rows = await client.query(
        `SELECT a.id, a.starts_at, a.contact_name, a.contact_phone, a.status, s.name
         FROM appointments a JOIN services s ON s.id = a.service_id
         WHERE a.status = 'confirmed' AND a.starts_at >= now() - interval '1 day'
         ORDER BY a.starts_at LIMIT 100`,
      );
      const waiting = await client.query("SELECT contact_name, contact_phone, created_at FROM waitlist_entries WHERE status = 'waiting' ORDER BY created_at");
      const groups = new Map();
      for (const row of rows.rows) {
        const when = new Date(row.starts_at);
        const zurich = formatZurich(when);
        if (!groups.has(zurich.date)) {
          const day = zurich.spoken.replace(/ à \d+ h \d{2}$/, "");
          groups.set(zurich.date, { label: day.charAt(0).toUpperCase() + day.slice(1), items: [] });
        }
        groups.get(zurich.date).items.push(row);
      }
      const items = groups.size
        ? [...groups.values()].map((group) => `<section class="admin-day"><h2>${escapeHtml(group.label)}</h2>${group.items.map((row) => {
          const time = formatZurich(new Date(row.starts_at)).spoken.match(/à (\d+ h \d{2})$/)?.[1] || "";
          return `<article class="admin-card"><header><h3>${escapeHtml(time)}</h3><p>${escapeHtml(row.name)}</p></header><p>${escapeHtml(row.contact_name)} — ${escapeHtml(row.contact_phone)}</p><details class="admin-confirm"><summary>Annuler</summary><form method="post"><input type="hidden" name="csrf" value="${token}"><input type="hidden" name="id" value="${row.id}"><p>Annuler la séance de ${escapeHtml(row.contact_name)} ?</p><button class="btn-danger" type="submit">Confirmer l’annulation</button></form></details></article>`;
        }).join("")}</section>`).join("")
        : `<article class="admin-card admin-void"><h2>Aucune séance à venir</h2><p>Les réservations confirmées se rangeront ici, jour par jour.</p></article>`;
      const waitItems = waiting.rows.length
        ? waiting.rows.map((row) => `<article class="admin-card"><p>${escapeHtml(row.contact_name)} — ${escapeHtml(row.contact_phone)}</p></article>`).join("")
        : `<article class="admin-card"><p class="admin-empty">Personne en attente.</p></article>`;
      return html(adminShell({
        title: "Réservations",
        section: "reservations",
        csrf: token,
        body: `<p class="admin-kicker">Agenda</p><h1>Réservations</h1><p class="admin-lead">Les séances confirmées, à l’heure de Zurich.</p>${items}<h2>Liste d’attente</h2>${waitItems}`,
      }), { cookies: [cookie] });
    } finally {
      client.release();
    }
  }

  return { servicesGet, serviceGet, servicePost, manageGet, managePost, icsGet, adminServices, adminHours, adminAppointments };
}
