export const SESSION_COOKIE = "admin_session";
export const CSRF_COOKIE = "admin_csrf";
const SESSION_MAX_AGE = 60 * 60 * 8;
const CSRF_MAX_AGE = 60 * 60;

function serialize(name, value, { secure, sameSite, maxAge }) {
  const parts = [`${name}=${value}`, "HttpOnly", "Path=/", `SameSite=${sameSite}`, `Max-Age=${maxAge}`];
  if (secure) parts.push("Secure");
  return parts.join("; ");
}

export function sessionCookie(token, { secure }) {
  return serialize(SESSION_COOKIE, token, { secure, sameSite: "Strict", maxAge: SESSION_MAX_AGE });
}

export function csrfCookie(token, { secure }) {
  return serialize(CSRF_COOKIE, token, { secure, sameSite: "Strict", maxAge: CSRF_MAX_AGE });
}

export function clearCookie(name, { secure }) {
  return serialize(name, "", { secure, sameSite: "Strict", maxAge: 0 });
}
