import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

test("preview is not indexed", () => assert.match(readFileSync("app/layout.tsx", "utf8"), /index:false/));

test("booking pages trace the shared stylesheet into the standalone image", () => {
  const config = readFileSync("next.config.mjs", "utf8");
  assert.match(config, /outputFileTracingIncludes/);
  assert.match(config, /globals\.css/);
});

test("database is not exposed", () => assert.doesNotMatch(readFileSync("compose.yaml", "utf8"), /5432:5432/));

test("readme describes the stack that is actually installed", () => {
  const readme = readFileSync("README.md", "utf8");
  const pkg = JSON.parse(readFileSync("package.json", "utf8"));
  assert.match(readme, /sans Drizzle/);
  assert.match(readme, /sans Auth\.js/);
  assert.match(readme, /SQL brut/);
  assert.doesNotMatch(readme, /FullCalendar|Playwright|Vitest|Tailwind/);
  assert.equal(pkg.dependencies["drizzle-orm"], undefined);
  assert.equal(pkg.dependencies["next-auth"], undefined);
  assert.equal(pkg.dependencies.next, "16.4.6");
  assert.equal(pkg.dependencies.sharp, "0.35.6");
  assert.equal(existsSync("package-lock.json"), true);
});

test("reproducible installs use npm ci", () => {
  const ci = readFileSync(".github/workflows/ci.yml", "utf8");
  const docker = readFileSync("Dockerfile", "utf8");
  assert.match(ci, /npm ci/);
  assert.doesNotMatch(ci, /npm install/);
  assert.match(docker, /npm ci/);
  assert.doesNotMatch(docker, /npm install/);
  assert.match(docker, /USER node/);
  const verify = readFileSync("scripts/verify.mjs", "utf8");
  for (const step of ["lint", "typecheck", "migrate", "test", "build"]) assert.match(verify, new RegExp(step));
});

test("compose defines the dev stack, least-privilege roles and healthchecks", () => {
  const compose = readFileSync("compose.yaml", "utf8");
  for (const service of ["db:", "web:", "worker:", "caddy:", "mailpit:", "migrate:"]) {
    assert.match(compose, new RegExp(`^  ${service}$`, "m"));
  }
  assert.match(compose, /MIGRATION_DB_USER/);
  assert.match(compose, /APP_DB_USER/);
  assert.match(compose, /healthcheck:/);
  assert.match(compose, /127\.0\.0\.1:2020\/healthz/);
  assert.doesNotMatch(compose, /"http:\/\/127\.0\.0\.1\/api\/health"/);
  assert.doesNotMatch(compose, /2020:2020/);
  assert.match(readFileSync("Caddyfile", "utf8"), /http:\/\/127\.0\.0\.1:2020/);
  assert.match(compose, /mailpit/);
  const example = readFileSync(".env.example", "utf8");
  for (const key of ["POSTGRES_PASSWORD=", "MIGRATION_DB_PASSWORD=", "APP_DB_PASSWORD=", "AUTH_SECRET=", "SITE_ORIGIN=", "COOKIE_SECURE="]) {
    assert.match(example, new RegExp(`^${key}`, "m"));
  }
  assert.match(example, /replace-with/);
  assert.doesNotMatch(example, /maicsito@gmail|BEGIN [A-Z ]*PRIVATE KEY/);
});
