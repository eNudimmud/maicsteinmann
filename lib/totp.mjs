import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function encodeBase32(buffer) {
  let bits = 0;
  let value = 0;
  let output = "";
  for (const byte of buffer) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      bits -= 5;
      output += ALPHABET[(value >>> bits) & 31];
      value &= (1 << bits) - 1;
    }
  }
  if (bits > 0) output += ALPHABET[(value << (5 - bits)) & 31];
  return output;
}

export function decodeBase32(input) {
  const clean = String(input).toUpperCase().replace(/=+$/g, "").replace(/\s+/g, "");
  if (!/^[A-Z2-7]*$/.test(clean)) throw new Error("Invalid base32");
  const bytes = [];
  let bits = 0;
  let value = 0;
  for (const char of clean) {
    value = (value << 5) | ALPHABET.indexOf(char);
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((value >>> bits) & 0xff);
      value &= (1 << bits) - 1;
    }
  }
  return Buffer.from(bytes);
}

export function generateSecret() {
  return encodeBase32(randomBytes(20));
}

function hotp(key, counter, digits) {
  const buffer = Buffer.alloc(8);
  buffer.writeBigUInt64BE(BigInt(counter));
  const hmac = createHmac("sha1", key).update(buffer).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary = (((hmac[offset] & 0x7f) << 24) | (hmac[offset + 1] << 16) | (hmac[offset + 2] << 8) | hmac[offset + 3]) >>> 0;
  return String(binary % 10 ** digits).padStart(digits, "0");
}

export function totpCode(key, timeMs, { digits = 6, step = 30 } = {}) {
  const counter = Math.floor(Number(timeMs) / 1000 / step);
  return hotp(key, counter, digits);
}

function sameText(left, right) {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function matchTotp(secret, code, timeMs, { digits = 6, step = 30, window = 1 } = {}) {
  if (typeof code !== "string" || !new RegExp(`^\\d{${digits}}$`).test(code)) return null;
  let key;
  try {
    key = decodeBase32(secret);
  } catch {
    return null;
  }
  const counter = Math.floor(Number(timeMs) / 1000 / step);
  for (let delta = -window; delta <= window; delta += 1) {
    const candidate = counter + delta;
    if (candidate < 0) continue;
    if (sameText(hotp(key, candidate, digits), code)) return candidate;
  }
  return null;
}

export function verifyTotp(secret, code, timeMs, options) {
  return matchTotp(secret, code, timeMs, options) !== null;
}

export function otpauthUri({ issuer, account, secret }) {
  const label = `${encodeURIComponent(issuer)}:${encodeURIComponent(account)}`;
  const params = new URLSearchParams({ secret, issuer, algorithm: "SHA1", digits: "6", period: "30" });
  return `otpauth://totp/${label}?${params}`;
}
