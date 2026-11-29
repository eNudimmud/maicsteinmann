import { adminApp } from "./app.mjs";

export function POST(request) {
  return adminApp().logoutPost(request);
}
