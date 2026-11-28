import { adminApp } from "./app.mjs";

export function GET(request) {
  return adminApp().adminGet(request);
}
