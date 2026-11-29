import { adminApp } from "./app.mjs";

export function GET(request) {
  return adminApp().enrollGet(request);
}

export function POST(request) {
  return adminApp().enrollPost(request);
}
