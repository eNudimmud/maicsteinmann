import test from "node:test";
import assert from "node:assert/strict";
import { decodeBase32, generateSecret, totpCode, verifyTotp } from "../lib/totp.mjs";

const secretAscii = Buffer.from("12345678901234567890", "ascii");
const secretBase32 = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";
const vectors = [
  [59, "94287082"],
  [1111111109, "07081804"],
  [1111111111, "14050471"],
  [1234567890, "89005924"],
  [2000000000, "69279037"],
  [20000000000, "65353130"],
];

test("TOTP matches the RFC 6238 SHA-1 vectors", () => {
  for (const [seconds, code] of vectors) {
    assert.equal(totpCode(secretAscii, seconds * 1000, { digits: 8 }), code);
    assert.equal(verifyTotp(secretBase32, code, seconds * 1000, { digits: 8 }), true);
    assert.equal(verifyTotp(secretBase32, code.slice(-6), seconds * 1000), true);
  }
});

test("TOTP accepts one step of clock skew and rejects a code from two steps away", () => {
  const code = totpCode(secretAscii, 59_000);
  assert.equal(verifyTotp(secretBase32, code, 59_000 + 30_000), true);
  assert.equal(verifyTotp(secretBase32, code, 59_000 + 60_000), false);
  assert.equal(verifyTotp(secretBase32, "000000", 59_000), false);
  assert.equal(verifyTotp(secretBase32, "12345", 59_000), false);
});

test("generated secrets are base32 and verify a current code", () => {
  const secret = generateSecret();
  assert.match(secret, /^[A-Z2-7]+$/);
  const now = Date.now();
  const code = totpCode(decodeBase32(secret), now);
  assert.equal(verifyTotp(secret, code, now), true);
});
