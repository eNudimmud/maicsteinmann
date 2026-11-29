import test from "node:test";
import assert from "node:assert/strict";
import pg from "pg";
import { hashPassword } from "../lib/password.mjs";
import { createAdminApp } from "../lib/admin-app.mjs";
import { decodeBase32, totpCode } from "../lib/totp.mjs";

const skip = process.env.TEST_DATABASE !== "1";
const origin = "http://cabinet.local";
const authSecret = "integration-auth-secret-32chars-min";
const password = "correct horse battery";
const email = "admin@example.invalid";
const now = 1_700_000_000_000;

function cookieValue(response, name) {
  const header = response.headers.getSetCookie().find((cookie) => cookie.startsWith(`${name}=`));
  if (!header) return "";
  return header.split(";")[0].slice(name.length + 1);
}

function formRequest(path, fields, { cookie = "", ip = "203.0.113.10" } = {}) {
  const body = new URLSearchParams();
  for (const [key, value] of Object.entries(fields)) body.set(key, value);
  const headers = {
    "content-type": "application/x-www-form-urlencoded",
    origin,
    "x-real-ip": ip,
  };
  if (cookie) headers.cookie = cookie;
  return new Request(`${origin}${path}`, { method: "POST", headers, body });
}

async function auditText(pool) {
  const result = await pool.query("SELECT action, metadata::text AS metadata, admin_id IS NOT NULL AS has_admin, ip_hash FROM admin_audit_log ORDER BY created_at, action");
  return result.rows;
}

test("admin authentication on PostgreSQL", { skip }, async (t) => {
  const pool = new pg.Pool({ max: 4 });
  const app = createAdminApp(pool, {
    siteOrigin: origin,
    secureCookies: false,
    authSecret,
    trustProxy: true,
    now: () => now,
  });
  const secureApp = createAdminApp(pool, {
    siteOrigin: origin,
    secureCookies: true,
    authSecret,
    trustProxy: true,
    now: () => now,
  });

  async function reset() {
    await pool.query("TRUNCATE admin_audit_log, admin_recovery_codes, admin_sessions, admin_login_limits, admin_accounts RESTART IDENTITY CASCADE");
  }

  async function seedAdmin({ enabled = true, address = email } = {}) {
    await pool.query("INSERT INTO admin_accounts (email, password_hash, enabled) VALUES ($1, $2, $3)", [address, await hashPassword(password), enabled]);
  }

  async function login(appUnderTest = app, address = email, secret = password, ip = "203.0.113.10") {
    const page = await appUnderTest.loginGet(new Request(`${origin}/admin/connexion`));
    const csrf = cookieValue(page, "admin_csrf");
    return appUnderTest.loginPost(formRequest("/admin/connexion", { csrf, email: address, password: secret }, { cookie: `admin_csrf=${csrf}`, ip }));
  }

  try {
    await t.test("rejects a cross-site login before creating a session", async () => {
      await reset();
      await seedAdmin();
      const page = await app.loginGet(new Request(`${origin}/admin/connexion`));
      const csrf = cookieValue(page, "admin_csrf");
      const response = await app.loginPost(new Request(`${origin}/admin/connexion`, {
        method: "POST",
        headers: {
          "content-type": "application/x-www-form-urlencoded",
          origin: "https://evil.example",
          cookie: `admin_csrf=${csrf}`,
          "x-real-ip": "203.0.113.10",
        },
        body: new URLSearchParams({ csrf, email, password }),
      }));
      assert.equal(response.status, 303);
      assert.match(response.headers.get("location"), /erreur=csrf/);
      assert.equal((await pool.query("SELECT count(*)::int AS n FROM admin_sessions")).rows[0].n, 0);
      const missing = await app.loginPost(formRequest("/admin/connexion", { email, password, csrf: "x".repeat(43) }, { cookie: `admin_csrf=${"y".repeat(43)}` }));
      assert.match(missing.headers.get("location"), /erreur=csrf/);
    });

    await t.test("does not reveal whether the account exists and keeps the password out of the audit log", async () => {
      await reset();
      await seedAdmin();
      const unknown = await login(app, "missing@example.invalid", password);
      const wrong = await login(app, email, "wrong horse battery");
      assert.match(unknown.headers.get("location"), /erreur=identifiants/);
      assert.match(wrong.headers.get("location"), /erreur=identifiants/);
      const page = await app.loginGet(new Request(unknown.headers.get("location").startsWith("http") ? unknown.headers.get("location") : origin + unknown.headers.get("location")));
      assert.match(await page.text(), /Adresse e-mail ou mot de passe incorrect/);
      const rows = await auditText(pool);
      assert.equal(rows.filter((row) => row.action === "login_failure").length, 2);
      const stored = JSON.stringify(rows);
      assert.equal(stored.includes(password), false);
      assert.equal(stored.includes("wrong horse battery"), false);
      assert.equal((await pool.query("SELECT count(*)::int AS n FROM admin_sessions")).rows[0].n, 0);
    });

    await t.test("locks the account after five failures, including a later correct password", async () => {
      await reset();
      await seedAdmin();
      for (let attempt = 0; attempt < 5; attempt += 1) {
        const response = await login(app, email, "wrong horse battery", "203.0.113.20");
        assert.match(response.headers.get("location"), /erreur=identifiants/);
      }
      const blocked = await login(app, email, password, "203.0.113.20");
      assert.match(blocked.headers.get("location"), /erreur=limite/);
      assert.equal((await pool.query("SELECT count(*)::int AS n FROM admin_sessions")).rows[0].n, 0);
      assert.ok((await auditText(pool)).some((row) => row.action === "login_rate_limited"));
      await pool.query("UPDATE admin_login_limits SET window_start = now() - interval '16 minutes'");
      const allowed = await login(app, email, password, "203.0.113.20");
      assert.match(allowed.headers.get("location"), /\/admin\/mfa\/enrolement$/);
    });

    await t.test("a disabled account cannot open a session", async () => {
      await reset();
      await seedAdmin({ enabled: false });
      const response = await login();
      assert.match(response.headers.get("location"), /erreur=identifiants/);
      const rows = await auditText(pool);
      assert.equal(rows[0].metadata.includes("disabled"), true);
      assert.equal((await pool.query("SELECT count(*)::int AS n FROM admin_sessions")).rows[0].n, 0);
    });

    await t.test("enrolls TOTP, shows recovery codes once, then protects the empty admin page", async () => {
      await reset();
      await seedAdmin();
      const loggedIn = await login();
      const pending = cookieValue(loggedIn, "admin_session");
      assert.match(loggedIn.headers.getSetCookie().join("\n"), /HttpOnly/);
      assert.match(loggedIn.headers.getSetCookie().join("\n"), /SameSite=Strict/);
      const secureLogin = await login(secureApp, "other@example.invalid");
      assert.equal(secureLogin.status, 303);
      await seedAdmin({ address: "other@example.invalid" });
      const secureResponse = await login(secureApp, "other@example.invalid");
      assert.match(secureResponse.headers.getSetCookie().join("\n"), /Secure/);

      const blocked = await app.adminGet(new Request(`${origin}/admin`, { headers: { cookie: `admin_session=${pending}` } }));
      assert.equal(blocked.status, 302);
      assert.match(blocked.headers.get("location"), /enrolement/);
      const enroll = await app.enrollGet(new Request(`${origin}/admin/mfa/enrolement`, { headers: { cookie: `admin_session=${pending}` } }));
      const enrollHtml = await enroll.text();
      assert.match(enrollHtml, /<h1>Authentification à deux facteurs<\/h1>/);
      assert.match(enrollHtml, /autocomplete="one-time-code"/);
      const secret = enrollHtml.match(/id="totp-secret">([^<]+)</)[1];
      const code = totpCode(decodeBase32(secret), now);
      const csrf = cookieValue(enroll, "admin_csrf");
      const wrong = await app.enrollPost(formRequest("/admin/mfa/enrolement", { csrf, code: "000000" }, { cookie: `admin_session=${pending}; admin_csrf=${csrf}` }));
      assert.match(await wrong.text(), /Code incorrect/);
      assert.equal((await pool.query("SELECT totp_enabled FROM admin_accounts WHERE email = $1", [email])).rows[0].totp_enabled, false);
      const confirmed = await app.enrollPost(formRequest("/admin/mfa/enrolement", { csrf, code }, { cookie: `admin_session=${pending}; admin_csrf=${csrf}` }));
      const confirmedHtml = await confirmed.text();
      const codes = [...confirmedHtml.matchAll(/class="recovery">([^<]+)</g)].map((match) => match[1]);
      assert.equal(codes.length, 10);
      assert.equal((await pool.query("SELECT totp_enabled FROM admin_accounts WHERE email = $1", [email])).rows[0].totp_enabled, true);
      const storedPending = (await pool.query("SELECT recovery_pending FROM admin_accounts WHERE email = $1", [email])).rows[0].recovery_pending;
      assert.equal(storedPending.includes(codes[0]), false);
      const replay = await app.enrollPost(formRequest("/admin/mfa/enrolement", { csrf, code }, { cookie: `admin_session=${pending}; admin_csrf=${csrf}` }));
      assert.match(await replay.text(), /Code incorrect/);
      const again = await app.enrollGet(new Request(`${origin}/admin/mfa/enrolement`, { headers: { cookie: `admin_session=${pending}` } }));
      assert.match(await again.text(), new RegExp(codes[0]));
      const ackCsrf = cookieValue(again, "admin_csrf");
      const ack = await app.enrollPost(formRequest("/admin/mfa/enrolement", { csrf: ackCsrf, ack: "1" }, { cookie: `admin_session=${pending}; admin_csrf=${ackCsrf}` }));
      assert.equal(ack.status, 303);
      assert.match(ack.headers.get("location"), /\/admin$/);
      const active = cookieValue(ack, "admin_session");
      assert.notEqual(active, pending);
      const stale = await app.adminGet(new Request(`${origin}/admin`, { headers: { cookie: `admin_session=${pending}` } }));
      assert.equal(stale.status, 302);
      const admin = await app.adminGet(new Request(`${origin}/admin`, { headers: { cookie: `admin_session=${active}` } }));
      const adminHtml = await admin.text();
      assert.equal(admin.status, 200);
      assert.match(adminHtml, /<h1>Administration<\/h1>/);
      assert.match(adminHtml, /href="\/admin\/prestations"/);
      assert.match(adminHtml, /href="\/admin\/horaires"/);
      assert.match(adminHtml, /href="\/admin\/rendez-vous"/);
      assert.match(adminHtml, /admin@example\.invalid/);
      assert.match(adminHtml, /<button type="submit">Se déconnecter<\/button>/);
      assert.doesNotMatch(adminHtml, /<script/i);
      assert.equal((await pool.query("SELECT recovery_pending FROM admin_accounts WHERE email = $1", [email])).rows[0].recovery_pending, null);

      const second = await login();
      assert.match(second.headers.get("location"), /\/admin\/mfa$/);
      const mfaCookie = cookieValue(second, "admin_session");
      const mfaPage = await app.mfaGet(new Request(`${origin}/admin/mfa`, { headers: { cookie: `admin_session=${mfaCookie}` } }));
      const mfaHtml = await mfaPage.text();
      assert.match(mfaHtml, /Code d'authentification ou code de récupération/);
      const mfaCsrf = cookieValue(mfaPage, "admin_csrf");
      const badCode = await app.mfaPost(formRequest("/admin/mfa", { csrf: mfaCsrf, code: "000000" }, { cookie: `admin_session=${mfaCookie}; admin_csrf=${mfaCsrf}` }));
      assert.match(await badCode.text(), /Code incorrect/);
      const fresh = totpCode(decodeBase32(secret), now + 30_000);
      const mfaOk = await app.mfaPost(formRequest("/admin/mfa", { csrf: mfaCsrf, code: fresh }, { cookie: `admin_session=${mfaCookie}; admin_csrf=${mfaCsrf}` }));
      assert.equal(mfaOk.status, 303);
      const entered = cookieValue(mfaOk, "admin_session");
      const home = await app.adminGet(new Request(`${origin}/admin`, { headers: { cookie: `admin_session=${entered}` } }));
      assert.equal(home.status, 200);

      const logoutPage = await home.text();
      const logoutCsrf = logoutPage.match(/name="csrf" value="([^"]+)"/)[1];
      const logout = await app.logoutPost(formRequest("/admin/deconnexion", { csrf: logoutCsrf }, { cookie: `admin_session=${entered}; admin_csrf=${logoutCsrf}` }));
      assert.equal(logout.status, 303);
      assert.match(logout.headers.get("location"), /\/admin\/connexion/);
      assert.match(logout.headers.getSetCookie().join("\n"), /admin_session=;/);
      const after = await app.adminGet(new Request(`${origin}/admin`, { headers: { cookie: `admin_session=${entered}` } }));
      assert.equal(after.status, 302);
    });

    await t.test("a recovery code signs in once and revokes the other sessions", async () => {
      await reset();
      await seedAdmin();
      const loggedIn = await login();
      const pending = cookieValue(loggedIn, "admin_session");
      const enroll = await app.enrollGet(new Request(`${origin}/admin/mfa/enrolement`, { headers: { cookie: `admin_session=${pending}` } }));
      const secret = (await enroll.text()).match(/id="totp-secret">([^<]+)</)[1];
      const csrf = cookieValue(enroll, "admin_csrf");
      const confirmed = await app.enrollPost(formRequest("/admin/mfa/enrolement", { csrf, code: totpCode(decodeBase32(secret), now) }, { cookie: `admin_session=${pending}; admin_csrf=${csrf}` }));
      const recovery = (await confirmed.text()).match(/class="recovery">([^<]+)</)[1];
      const ackPage = await app.enrollGet(new Request(`${origin}/admin/mfa/enrolement`, { headers: { cookie: `admin_session=${pending}` } }));
      const ackCsrf = cookieValue(ackPage, "admin_csrf");
      const ack = await app.enrollPost(formRequest("/admin/mfa/enrolement", { csrf: ackCsrf, ack: "1" }, { cookie: `admin_session=${pending}; admin_csrf=${ackCsrf}` }));
      const kept = cookieValue(ack, "admin_session");
      const challenge = await login(app, email, password, "203.0.113.30");
      const challengeCookie = cookieValue(challenge, "admin_session");
      const mfaPage = await app.mfaGet(new Request(`${origin}/admin/mfa`, { headers: { cookie: `admin_session=${challengeCookie}` } }));
      const mfaCsrf = cookieValue(mfaPage, "admin_csrf");
      const used = await app.mfaPost(formRequest("/admin/mfa", { csrf: mfaCsrf, code: recovery }, { cookie: `admin_session=${challengeCookie}; admin_csrf=${mfaCsrf}`, ip: "203.0.113.30" }));
      assert.equal(used.status, 303);
      const replacement = cookieValue(used, "admin_session");
      const old = await app.adminGet(new Request(`${origin}/admin`, { headers: { cookie: `admin_session=${kept}` } }));
      assert.equal(old.status, 302);
      const current = await app.adminGet(new Request(`${origin}/admin`, { headers: { cookie: `admin_session=${replacement}` } }));
      assert.equal(current.status, 200);
      const againPage = await app.mfaGet(new Request(`${origin}/admin/mfa`, { headers: { cookie: `admin_session=${challengeCookie}` } }));
      assert.equal(againPage.status, 302);
      const freshLogin = await login(app, email, password, "203.0.113.31");
      const freshCookie = cookieValue(freshLogin, "admin_session");
      const freshPage = await app.mfaGet(new Request(`${origin}/admin/mfa`, { headers: { cookie: `admin_session=${freshCookie}` } }));
      const freshCsrf = cookieValue(freshPage, "admin_csrf");
      const reused = await app.mfaPost(formRequest("/admin/mfa", { csrf: freshCsrf, code: recovery }, { cookie: `admin_session=${freshCookie}; admin_csrf=${freshCsrf}`, ip: "203.0.113.31" }));
      assert.match(await reused.text(), /Code incorrect/);
      const rows = await auditText(pool);
      assert.ok(rows.some((row) => row.action === "recovery_code_used"));
      assert.ok(rows.some((row) => row.action === "logout" || row.action === "mfa_success" || row.action === "sessions_revoked"));
    });

    await t.test("an expired session is rejected", async () => {
      await reset();
      await seedAdmin();
      const loggedIn = await login();
      const pending = cookieValue(loggedIn, "admin_session");
      await pool.query("UPDATE admin_sessions SET expires_at = now() - interval '1 minute'");
      const response = await app.enrollGet(new Request(`${origin}/admin/mfa/enrolement`, { headers: { cookie: `admin_session=${pending}` } }));
      assert.equal(response.status, 302);
      assert.match(response.headers.get("location"), /\/admin\/connexion/);
    });

    await t.test("escapes the administrator email on the admin page", async () => {
      await reset();
      const odd = `a<b>"@example.invalid`;
      await seedAdmin({ address: odd });
      const loggedIn = await login(app, odd);
      const pending = cookieValue(loggedIn, "admin_session");
      const enroll = await app.enrollGet(new Request(`${origin}/admin/mfa/enrolement`, { headers: { cookie: `admin_session=${pending}` } }));
      const secret = (await enroll.text()).match(/id="totp-secret">([^<]+)</)[1];
      const csrf = cookieValue(enroll, "admin_csrf");
      await app.enrollPost(formRequest("/admin/mfa/enrolement", { csrf, code: totpCode(decodeBase32(secret), now) }, { cookie: `admin_session=${pending}; admin_csrf=${csrf}` }));
      const ackPage = await app.enrollGet(new Request(`${origin}/admin/mfa/enrolement`, { headers: { cookie: `admin_session=${pending}` } }));
      const ackCsrf = cookieValue(ackPage, "admin_csrf");
      const ack = await app.enrollPost(formRequest("/admin/mfa/enrolement", { csrf: ackCsrf, ack: "1" }, { cookie: `admin_session=${pending}; admin_csrf=${ackCsrf}` }));
      const active = cookieValue(ack, "admin_session");
      const admin = await app.adminGet(new Request(`${origin}/admin`, { headers: { cookie: `admin_session=${active}` } }));
      const html = await admin.text();
      assert.match(html, /a&lt;b&gt;&quot;@example\.invalid/);
      assert.doesNotMatch(html, /a<b>"@example\.invalid/);
    });
  } finally {
    await pool.end();
  }
});
