import { randomBytes, timingSafeEqual } from "node:crypto";

export function newCsrfToken() {
  return randomBytes(32).toString("base64url");
}

export function readCookie(request, name) {
  const header = request.headers.get("cookie") || "";
  for (const part of header.split(";")) {
    const trimmed = part.trim();
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    if (trimmed.slice(0, eq) === name) return trimmed.slice(eq + 1);
  }
  return "";
}

export function tokensMatch(left, right) {
  if (typeof left !== "string" || typeof right !== "string" || left.length !== 43 || right.length !== 43) return false;
  return timingSafeEqual(Buffer.from(left), Buffer.from(right));
}

export function originAllowed(request, siteOrigin) {
  const origin = request.headers.get("origin");
  if (origin && origin !== "null") return origin === siteOrigin;
  if (request.headers.get("sec-fetch-site") === "same-origin") return true;
  const referer = request.headers.get("referer");
  if (!referer) return false;
  try {
    return new URL(referer).origin === siteOrigin;
  } catch {
    return false;
  }
}

export function clientIp(request, trustProxy) {
  if (trustProxy) {
    const real = request.headers.get("x-real-ip")?.trim() || "";
    if (/^[0-9a-fA-F:.]+$/.test(real)) return real;
  }
  return "local";
}
