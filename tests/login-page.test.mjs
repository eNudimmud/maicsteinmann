import test from "node:test";
import assert from "node:assert/strict";
import { createAdminApp } from "../lib/admin-app.mjs";

const secret = "a".repeat(32);

function app(secureCookies = true) {
  return createAdminApp(null, {
    siteOrigin: "http://cabinet.local",
    secureCookies,
    authSecret: secret,
    trustProxy: false,
    now: () => 1_700_000_000_000,
  });
}

test("login page is a minimal accessible French form without scripts", async () => {
  const response = await app().loginGet(new Request("http://cabinet.local/admin/connexion"));
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type"), /text\/html/);
  assert.match(response.headers.get("content-security-policy"), /default-src 'none'/);
  assert.match(response.headers.get("cache-control"), /no-store/);
  assert.match(html, /<html lang="fr-CH">/);
  assert.match(html, /<title>Connexion administrateur<\/title>/);
  assert.match(html, /<h1>Connexion administrateur<\/h1>/);
  assert.match(html, /<label for="email">Adresse e-mail<\/label>/);
  assert.match(html, /<input id="email" name="email" type="email" autocomplete="username" required>/);
  assert.match(html, /<label for="password">Mot de passe<\/label>/);
  assert.match(html, /<input id="password" name="password" type="password" autocomplete="current-password" required>/);
  assert.match(html, /<button type="submit">Se connecter<\/button>/);
  assert.match(html, /name="csrf" value="[^"]+"/);
  assert.match(html, /href="#contenu"/);
  assert.doesNotMatch(html, /<script/i);
  const csrf = response.headers.getSetCookie().find((cookie) => cookie.startsWith("admin_csrf="));
  assert.match(csrf, /HttpOnly/);
  assert.match(csrf, /SameSite=Strict/);
  assert.match(csrf, /Secure/);
});

test("login errors are announced and the query is not echoed", async () => {
  const response = await app(false).loginGet(new Request("http://cabinet.local/admin/connexion?erreur=identifiants&note=<script>"));
  const html = await response.text();
  assert.match(html, /<p role="alert">Adresse e-mail ou mot de passe incorrect\.<\/p>/);
  assert.doesNotMatch(html, /<script>/);
  const limited = await app(false).loginGet(new Request("http://cabinet.local/admin/connexion?erreur=limite"));
  assert.match(await limited.text(), /Trop de tentatives/);
});
