import { createHash, randomInt } from "node:crypto";

const ALPHABET = "abcdefghijkmnpqrstuvwxyz23456789";

export function generateRecoveryCodes(count = 10) {
  const codes = [];
  for (let index = 0; index < count; index += 1) {
    let raw = "";
    for (let digit = 0; digit < 8; digit += 1) raw += ALPHABET[randomInt(ALPHABET.length)];
    codes.push(`${raw.slice(0, 4)}-${raw.slice(4)}`);
  }
  return codes;
}

export function normalizeRecoveryCode(input) {
  return String(input || "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

export function hashRecoveryCode(code) {
  return createHash("sha256").update(normalizeRecoveryCode(code)).digest();
}
