import { getPool } from "../db.mjs";
import { createBookingHttp } from "../booking-http.mjs";

let http;

function bookingHttp() {
  if (!http) {
    http = createBookingHttp(getPool(), {
      siteOrigin: process.env.SITE_ORIGIN || "http://127.0.0.1:8080",
      secureCookies: process.env.COOKIE_SECURE === "1",
      authSecret: process.env.AUTH_SECRET || "",
      trustProxy: process.env.TRUST_PROXY === "1",
    });
  }
  return http;
}

export function servicesGet(request) {
  return bookingHttp().servicesGet(request);
}

export function serviceGet(request, serviceId) {
  return bookingHttp().serviceGet(request, serviceId);
}

export function servicePost(request, serviceId) {
  return bookingHttp().servicePost(request, serviceId);
}

export function manageGet(request, token) {
  return bookingHttp().manageGet(request, token);
}

export function managePost(request, token) {
  return bookingHttp().managePost(request, token);
}

export function icsGet(token) {
  return bookingHttp().icsGet(token);
}

export function adminServices(request) {
  return bookingHttp().adminServices(request);
}

export function adminHours(request) {
  return bookingHttp().adminHours(request);
}

export function adminAppointments(request) {
  return bookingHttp().adminAppointments(request);
}
