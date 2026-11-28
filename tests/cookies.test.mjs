import test from "node:test";
import assert from "node:assert/strict";
import { csrfCookie, sessionCookie, clearCookie } from "../lib/cookies.mjs";
import { originAllowed, tokensMatch } from "../lib/csrf.mjs";
import { encryptString, decryptString } from "../lib/secret-box.mjs";

test("session and CSRF cookies are host-only and inaccessible to scripts", () => {
  const session = sessionCookie("abc", { secure: true });
  assert.match(session, /^admin_session=abc;/);
  assert.match(session, /HttpOnly/);
  assert.match(session, /SameSite=Strict/);
  assert.match(session, /Secure/);
  assert.match(session, /Path=\//);
  assert.doesNotMatch(session, /Domain=/);
  const csrf = csrfCookie("def", { secure: true });
  assert.match(csrf, /^admin_csrf=def;/);
  assert.match(csrf, /HttpOnly/);
  assert.match(csrf, /SameSite=Strict/);
  assert.match(csrf, /Secure/);
  assert.doesNotMatch(clearCookie("admin_session", { secure: true }), /Domain=/);
  assert.match(clearCookie("admin_session", { secure: false }), /Max-Age=0/);
  assert.doesNotMatch(sessionCookie("abc", { secure: false }), /Secure/);
});

test("origin checks reject a missing or foreign origin", () => {
  const site = "http://cabinet.local";
  assert.equal(originAllowed(new Request("http://cabinet.local/admin/connexion", { headers: { origin: site } }), site), true);
  assert.equal(originAllowed(new Request("http://cabinet.local/admin/connexion", { headers: { origin: "https://evil.example" } }), site), false);
  assert.equal(originAllowed(new Request("http://cabinet.local/admin/connexion", { headers: { referer: "http://cabinet.local/admin/connexion" } }), site), true);
  assert.equal(originAllowed(new Request("http://cabinet.local/admin/connexion", { headers: { referer: "https://evil.example/admin/connexion" } }), site), false);
  assert.equal(originAllowed(new Request("http://cabinet.local/admin/connexion"), site), false);
  assert.equal(originAllowed(new Request("http://cabinet.local/admin/connexion", { headers: { origin: "null" } }), site), false);
  assert.equal(originAllowed(new Request("http://cabinet.local/admin/connexion", { headers: { origin: "null", "sec-fetch-site": "same-origin" } }), site), true);
  assert.equal(originAllowed(new Request("http://cabinet.local/admin/connexion", { headers: { origin: "https://evil.example", "sec-fetch-site": "same-origin" } }), site), false);
  assert.equal(tokensMatch("a".repeat(43), "a".repeat(43)), true);
  assert.equal(tokensMatch("a".repeat(43), "b".repeat(43)), false);
  assert.equal(tokensMatch("short", "a".repeat(43)), false);
});

test("secret box round-trips and rejects tampering", () => {
  const secret = "x".repeat(32);
  const encrypted = encryptString("JBSWY3DPEHPK3PXP", secret);
  assert.equal(decryptString(encrypted, secret), "JBSWY3DPEHPK3PXP");
  assert.notEqual(encrypted, "JBSWY3DPEHPK3PXP");
  assert.throws(() => decryptString(encrypted.slice(0, -2) + "aa", secret));
  assert.throws(() => encryptString("secret", "too-short"));
});
