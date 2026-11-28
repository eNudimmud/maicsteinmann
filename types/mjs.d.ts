declare module "*.mjs" {
  export function GET(request: Request): Promise<Response> | Response;
  export function POST(request: Request): Promise<Response> | Response;
}
