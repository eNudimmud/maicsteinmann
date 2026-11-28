import { adminApp } from "./app.mjs";

export function GET(request) {
  return adminApp().mfaGet(request);
}

export function POST(request) {
  return adminApp().mfaPost(request);
}
