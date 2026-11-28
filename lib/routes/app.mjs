import pg from "pg";
import { createAdminApp, readAuthOptions } from "../admin-app.mjs";

let app;

export function adminApp() {
  if (!app) app = createAdminApp(new pg.Pool({ max: 5 }), readAuthOptions(process.env));
  return app;
}
