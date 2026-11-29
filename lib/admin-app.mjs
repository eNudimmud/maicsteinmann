import { verifyPassword } from "./password.mjs";
import { CSRF_COOKIE, SESSION_COOKIE, clearCookie, csrfCookie, sessionCookie } from "./cookies.mjs";
import { clientIp, newCsrfToken, originAllowed, readCookie, tokensMatch } from "./csrf.mjs";
import { deleteAllSessions, deleteSession, digestToken, findSession, insertSession } from "./admin-session.mjs";
import { writeAudit } from "./audit.mjs";
import { clearFailures, loginKeys, mfaKeys, rateLimited, recordFailure } from "./rate-limit.mjs";
import { decryptString, encryptString } from "./secret-box.mjs";
import { generateSecret, matchTotp, otpauthUri } from "./totp.mjs";
import { generateRecoveryCodes, hashRecoveryCode, normalizeRecoveryCode } from "./recovery.mjs";
import { adminPage, enrollPage, errorPage, loginError, loginPage, mfaPage, recoveryPage } from "./html.mjs";

const DUMMY_HASH = "scrypt:ddb0e3e5f88033ae7a352305d993b0fe:ebe31e19c39e17a95dfa0d003de71ee1f06792cbcbeb565204393a24235995c7482dc622d689171c180c7931b7212825da451aa94b382ec7a16c361ecb7995e6";
const CSP = "default-src 'none'; style-src 'unsafe-inline'; font-src 'self'; img-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'";

export function readAuthOptions(env) {
  return {
    siteOrigin: env.SITE_ORIGIN || "http://127.0.0.1:8080",
    secureCookies: env.COOKIE_SECURE === "1",
    authSecret: env.AUTH_SECRET || "",
    trustProxy: env.TRUST_PROXY === "1",
    now: () => Date.now(),
  };
}

function normalizeEmail(value) {
  if (typeof value !== "string") return "";
  const email = value.trim().toLowerCase();
  if (email.length < 3 || email.length > 320 || /\s/.test(email) || !email.includes("@")) return "";
  return email;
}

function htmlResponse(body, { status = 200, cookies = [] } = {}) {
  const headers = new Headers();
  headers.set("content-type", "text/html; charset=utf-8");
  headers.set("cache-control", "no-store");
  headers.set("content-security-policy", CSP);
  headers.set("x-content-type-options", "nosniff");
  headers.set("referrer-policy", "same-origin");
  for (const cookie of cookies) headers.append("set-cookie", cookie);
  return new Response(body, { status, headers });
}

function redirect(location, { status = 303, cookies = [] } = {}) {
  const headers = new Headers();
  headers.set("location", location);
  headers.set("cache-control", "no-store");
  for (const cookie of cookies) headers.append("set-cookie", cookie);
  return new Response(null, { status, headers });
}

export function createAdminApp(pool, options) {
  const secure = Boolean(options.secureCookies);
  const siteOrigin = options.siteOrigin;
  const now = options.now || (() => Date.now());

  async function transaction(fn) {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const value = await fn(client);
      await client.query("COMMIT");
      return value;
    } catch (error) {
      try {
        await client.query("ROLLBACK");
      } catch {
        // The connection is discarded by release.
      }
      throw error;
    } finally {
      client.release();
    }
  }

  function csrfPair() {
    const token = newCsrfToken();
    return { token, cookie: csrfCookie(token, { secure }) };
  }

  function sessionCookies(token, csrf) {
    return [sessionCookie(token, { secure }), csrfCookie(csrf, { secure })];
  }

  async function formFields(request) {
    try {
      return await request.formData();
    } catch {
      return null;
    }
  }

  function requestOk(request, form) {
    if (!form) return false;
    return originAllowed(request, siteOrigin) && tokensMatch(readCookie(request, CSRF_COOKIE), String(form.get("csrf") || ""));
  }

  async function sessionFrom(request) {
    return transaction((client) => findSession(client, readCookie(request, SESSION_COOKIE)));
  }

  function destinationFor(account) {
    if (!account.totp_enabled) return { state: "pending_enrollment", location: "/admin/mfa/enrolement" };
    if (account.recovery_pending) return { state: "pending_recovery_ack", location: "/admin/mfa/enrolement" };
    return { state: "pending_mfa", location: "/admin/mfa" };
  }

  async function loginGet(request) {
    const url = new URL(request.url);
    const { token, cookie } = csrfPair();
    return htmlResponse(loginPage({ csrf: token, error: loginError(url.searchParams.get("erreur")) }), { secure, cookies: [cookie] });
  }

  async function loginPost(request) {
    const form = await formFields(request);
    const ip = clientIp(request, options.trustProxy);
    if (!requestOk(request, form)) {
      await transaction((client) => writeAudit(client, { action: "login_failure", metadata: { reason: "csrf" }, ip }));
      return redirect("/admin/connexion?erreur=csrf");
    }
    const email = normalizeEmail(form.get("email"));
    const password = String(form.get("password") || "");
    return transaction(async (client) => {
      const keys = loginKeys(email || "invalid", ip);
      if (await rateLimited(client, keys)) {
        await writeAudit(client, { action: "login_rate_limited", metadata: { reason: "rate_limited" }, ip });
        return redirect("/admin/connexion?erreur=limite");
      }
      const found = email
        ? await client.query("SELECT id, email, password_hash, enabled, totp_enabled, recovery_pending FROM admin_accounts WHERE email = $1", [email])
        : { rows: [] };
      const account = found.rows[0] || null;
      const passwordOk = await verifyPassword(password, account?.password_hash || DUMMY_HASH);
      if (!account || !account.enabled || !passwordOk) {
        await recordFailure(client, keys);
        const reason = !account ? "unknown_account" : !account.enabled ? "disabled" : "bad_password";
        await writeAudit(client, { adminId: account?.id || null, action: "login_failure", metadata: { reason }, ip });
        return redirect("/admin/connexion?erreur=identifiants");
      }
      await clearFailures(client, keys);
      const next = destinationFor(account);
      const token = await insertSession(client, account.id, next.state);
      await writeAudit(client, { adminId: account.id, action: "login_password_ok", ip });
      const { token: csrf } = csrfPair();
      return redirect(next.location, { cookies: sessionCookies(token, csrf) });
    });
  }

  async function ensureSecret(client, session) {
    if (session.totp_secret) return decryptString(session.totp_secret, options.authSecret);
    const secret = generateSecret();
    const encrypted = encryptString(secret, options.authSecret);
    const saved = await client.query(
      "UPDATE admin_accounts SET totp_secret = $2 WHERE id = $1 AND totp_secret IS NULL RETURNING totp_secret",
      [session.id, encrypted],
    );
    if (saved.rowCount === 1) return secret;
    const current = await client.query("SELECT totp_secret FROM admin_accounts WHERE id = $1", [session.id]);
    return decryptString(current.rows[0].totp_secret, options.authSecret);
  }

  function recoveryCodes(session) {
    if (!session.recovery_pending) return null;
    return JSON.parse(decryptString(session.recovery_pending, options.authSecret));
  }

  async function enrollGet(request) {
    const session = await sessionFrom(request);
    if (!session) return redirect("/admin/connexion", { status: 302 });
    if (session.state === "active") return redirect("/admin", { status: 302 });
    if (session.state === "pending_mfa") return redirect("/admin/mfa", { status: 302 });
    const { token, cookie } = csrfPair();
    return transaction(async (client) => {
      const fresh = await findSession(client, readCookie(request, SESSION_COOKIE));
      if (!fresh) return redirect("/admin/connexion", { status: 302 });
      const codes = recoveryCodes(fresh);
      if (codes) return htmlResponse(recoveryPage({ csrf: token, codes }), { cookies: [cookie] });
      const secret = await ensureSecret(client, fresh);
      const uri = otpauthUri({ issuer: "Maïc Steinmann", account: fresh.email, secret });
      return htmlResponse(enrollPage({ csrf: token, secret, uri }), { cookies: [cookie] });
    });
  }

  async function enrollPost(request) {
    const form = await formFields(request);
    const ip = clientIp(request, options.trustProxy);
    if (!requestOk(request, form)) return redirect("/admin/mfa/enrolement?erreur=csrf");
    const token = readCookie(request, SESSION_COOKIE);
    return transaction(async (client) => {
      const session = await findSession(client, token);
      if (!session) return redirect("/admin/connexion", { status: 302 });
      if (form.get("ack") === "1" && session.recovery_pending) {
        await client.query("UPDATE admin_accounts SET recovery_pending = NULL WHERE id = $1", [session.id]);
        await deleteSession(client, token);
        const active = await insertSession(client, session.id, "active");
        await writeAudit(client, { adminId: session.id, action: "recovery_codes_acknowledged", ip });
        const { token: csrf } = csrfPair();
        return redirect("/admin", { cookies: sessionCookies(active, csrf) });
      }
      const keys = mfaKeys(session.id, ip);
      if (await rateLimited(client, keys)) {
        await writeAudit(client, { adminId: session.id, action: "mfa_failure", metadata: { reason: "rate_limited" }, ip });
        const { token: csrf, cookie } = csrfPair();
        const codes = recoveryCodes(session);
        const body = codes
          ? recoveryPage({ csrf, codes, error: "Trop de tentatives. Réessayez dans quelques minutes." })
          : enrollPage({ csrf, secret: "", uri: "", error: "Trop de tentatives. Réessayez dans quelques minutes." });
        return htmlResponse(body, { cookies: [cookie] });
      }
      const secret = session.totp_secret ? decryptString(session.totp_secret, options.authSecret) : "";
      const step = matchTotp(secret, String(form.get("code") || "").trim(), now());
      const accepted = step !== null
        ? await client.query(
          `UPDATE admin_accounts
           SET totp_enabled = true, totp_confirmed_at = COALESCE(totp_confirmed_at, now()), totp_last_step = $2,
               recovery_pending = COALESCE(recovery_pending, $3)
           WHERE id = $1 AND totp_secret IS NOT NULL AND (totp_last_step IS NULL OR totp_last_step < $2)
           RETURNING id, totp_enabled`,
          [session.id, step, session.recovery_pending || encryptString(JSON.stringify(generateRecoveryCodes()), options.authSecret)],
        )
        : { rowCount: 0 };
      if (accepted.rowCount !== 1) {
        await recordFailure(client, keys);
        await writeAudit(client, { adminId: session.id, action: "mfa_failure", metadata: { reason: "bad_code" }, ip });
        const { token: csrf, cookie } = csrfPair();
        const latest = await findSession(client, token);
        const codes = latest ? recoveryCodes(latest) : null;
        if (codes) return htmlResponse(recoveryPage({ csrf, codes, error: "Code incorrect." }), { cookies: [cookie] });
        const shown = latest?.totp_secret ? decryptString(latest.totp_secret, options.authSecret) : secret;
        return htmlResponse(enrollPage({
          csrf,
          secret: shown,
          uri: otpauthUri({ issuer: "Maïc Steinmann", account: session.email, secret: shown }),
          error: "Code incorrect.",
        }), { cookies: [cookie] });
      }
      await clearFailures(client, keys);
      await client.query("UPDATE admin_sessions SET state = 'pending_recovery_ack' WHERE token_hash = $1", [digestToken(token)]);
      if (!session.totp_enabled) {
        const codes = JSON.parse(decryptString((await client.query("SELECT recovery_pending FROM admin_accounts WHERE id = $1", [session.id])).rows[0].recovery_pending, options.authSecret));
        const hashes = codes.map((code) => hashRecoveryCode(code));
        await client.query("DELETE FROM admin_recovery_codes WHERE admin_id = $1 AND used_at IS NULL", [session.id]);
        for (const codeHash of hashes) {
          await client.query("INSERT INTO admin_recovery_codes (code_hash, admin_id) VALUES ($1, $2)", [codeHash, session.id]);
        }
        await writeAudit(client, { adminId: session.id, action: "mfa_enrolled", ip });
      }
      const { token: csrf, cookie } = csrfPair();
      const codes = JSON.parse(decryptString((await client.query("SELECT recovery_pending FROM admin_accounts WHERE id = $1", [session.id])).rows[0].recovery_pending, options.authSecret));
      return htmlResponse(recoveryPage({ csrf, codes }), { cookies: [cookie] });
    });
  }

  async function mfaGet(request) {
    const session = await sessionFrom(request);
    if (!session) return redirect("/admin/connexion", { status: 302 });
    if (session.state === "active") return redirect("/admin", { status: 302 });
    if (session.state !== "pending_mfa") return redirect("/admin/mfa/enrolement", { status: 302 });
    const { token, cookie } = csrfPair();
    return htmlResponse(mfaPage({ csrf: token }), { cookies: [cookie] });
  }

  async function mfaPost(request) {
    const form = await formFields(request);
    const ip = clientIp(request, options.trustProxy);
    if (!requestOk(request, form)) return redirect("/admin/mfa?erreur=csrf");
    const token = readCookie(request, SESSION_COOKIE);
    const code = String(form.get("code") || "").trim();
    return transaction(async (client) => {
      const session = await findSession(client, token);
      if (!session || session.state !== "pending_mfa") return redirect("/admin/connexion", { status: 302 });
      const keys = mfaKeys(session.id, ip);
      if (await rateLimited(client, keys)) {
        await writeAudit(client, { adminId: session.id, action: "mfa_failure", metadata: { reason: "rate_limited" }, ip });
        const { token: csrf, cookie } = csrfPair();
        return htmlResponse(mfaPage({ csrf, error: "Trop de tentatives. Réessayez dans quelques minutes." }), { cookies: [cookie] });
      }
      const digits = /^\d{6}$/.test(code);
      let accepted = false;
      if (digits) {
        const secret = decryptString(session.totp_secret, options.authSecret);
        const step = matchTotp(secret, code, now());
        if (step !== null) {
          const updated = await client.query(
            "UPDATE admin_accounts SET totp_last_step = $2 WHERE id = $1 AND (totp_last_step IS NULL OR totp_last_step < $2) RETURNING id",
            [session.id, step],
          );
          accepted = updated.rowCount === 1;
        }
      } else if (normalizeRecoveryCode(code).length === 8) {
        const used = await client.query(
          "UPDATE admin_recovery_codes SET used_at = now() WHERE admin_id = $1 AND code_hash = $2 AND used_at IS NULL RETURNING code_hash",
          [session.id, hashRecoveryCode(code)],
        );
        if (used.rowCount === 1) {
          await deleteAllSessions(client, session.id);
          await writeAudit(client, { adminId: session.id, action: "recovery_code_used", metadata: { method: "recovery" }, ip });
          await writeAudit(client, { adminId: session.id, action: "sessions_revoked", ip });
          const active = await insertSession(client, session.id, "active");
          await clearFailures(client, keys);
          const { token: csrf } = csrfPair();
          return redirect("/admin", { cookies: sessionCookies(active, csrf) });
        }
      }
      if (!accepted) {
        await recordFailure(client, keys);
        await writeAudit(client, { adminId: session.id, action: "mfa_failure", metadata: { reason: "bad_code" }, ip });
        const { token: csrf, cookie } = csrfPair();
        return htmlResponse(mfaPage({ csrf, error: "Code incorrect." }), { cookies: [cookie] });
      }
      await deleteSession(client, token);
      const active = await insertSession(client, session.id, "active");
      await clearFailures(client, keys);
      await writeAudit(client, { adminId: session.id, action: "mfa_success", metadata: { method: "totp" }, ip });
      const { token: csrf } = csrfPair();
      return redirect("/admin", { cookies: sessionCookies(active, csrf) });
    });
  }

  async function logoutPost(request) {
    const form = await formFields(request);
    const ip = clientIp(request, options.trustProxy);
    if (!requestOk(request, form)) return redirect("/admin/connexion?erreur=csrf");
    const token = readCookie(request, SESSION_COOKIE);
    await transaction(async (client) => {
      const adminId = await deleteSession(client, token);
      if (adminId) await writeAudit(client, { adminId, action: "logout", ip });
    });
    return redirect("/admin/connexion", {
      cookies: [clearCookie(SESSION_COOKIE, { secure }), clearCookie(CSRF_COOKIE, { secure })],
    });
  }

  async function adminGet(request) {
    const session = await sessionFrom(request);
    if (!session) return redirect("/admin/connexion", { status: 302 });
    if (session.state === "pending_mfa") return redirect("/admin/mfa", { status: 302 });
    if (session.state !== "active") return redirect("/admin/mfa/enrolement", { status: 302 });
    const { token, cookie } = csrfPair();
    return htmlResponse(adminPage({ csrf: token, email: session.email }), { cookies: [cookie] });
  }

  function guarded(fn) {
    return async (request) => {
      try {
        return await fn(request);
      } catch (error) {
        console.error(error instanceof Error ? error.message : "admin error");
        return htmlResponse(errorPage(), { status: 500 });
      }
    };
  }

  return {
    loginGet: guarded(loginGet),
    loginPost: guarded(loginPost),
    enrollGet: guarded(enrollGet),
    enrollPost: guarded(enrollPost),
    mfaGet: guarded(mfaGet),
    mfaPost: guarded(mfaPost),
    logoutPost: guarded(logoutPost),
    adminGet: guarded(adminGet),
  };
}
