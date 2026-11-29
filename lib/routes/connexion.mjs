import { adminApp } from "./app.mjs";

export function GET(request) {
  return adminApp().loginGet(request);
}

export function POST(request) {
  return adminApp().loginPost(request);
}
