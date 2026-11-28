declare module "*.mjs" {
  export function GET(request: Request): Promise<Response> | Response;
  export function POST(request: Request): Promise<Response> | Response;
}

declare module "../lib/public-site.mjs" {
  export const publicPaths: string[];
  export function businessJsonLd(origin: string): Record<string, unknown>;
}
