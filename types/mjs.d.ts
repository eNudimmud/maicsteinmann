type SitePage = { eyebrow: string; title: string; lede: string; body: string };
type SiteFaq = { id: string; question: string; answer: string; position: number; published: boolean };
type SitePost = { id: string; slug: string; title: string; excerpt: string; body: string; image: string; published: boolean; published_at: string | null };
type SiteContent = {
  pages: Record<string, SitePage>;
  faq: SiteFaq[];
  posts: SitePost[];
  cabinet: {
    address: string;
    phone: string;
    cancellation: string;
    retention_days: number | null;
    practitioner_email: string;
    price_cents: number;
    duration_minutes: number;
  };
};

declare module "*.mjs" {
  export function GET(request: Request): Promise<Response> | Response;
  export function POST(request: Request): Promise<Response> | Response;
  export function getPool(): { query: (text: string, values?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }> };
  export function loadSite(pool: unknown): Promise<SiteContent>;
  export function businessJsonLd(origin: string): Record<string, unknown>;
  export const publicPaths: string[];
  export function createContentHttp(
    pool: unknown,
    options: { siteOrigin: string; secureCookies: boolean },
  ): { handle(request: Request): Promise<Response> };
  export function servicesGet(request: Request): Promise<Response>;
  export function serviceGet(request: Request, serviceId: string): Promise<Response>;
  export function servicePost(request: Request, serviceId: string): Promise<Response>;
  export function manageGet(request: Request, token: string): Promise<Response>;
  export function managePost(request: Request, token: string): Promise<Response>;
  export function icsGet(token: string): Promise<Response>;
  export function adminServices(request: Request): Promise<Response>;
  export function adminHours(request: Request): Promise<Response>;
  export function adminAppointments(request: Request): Promise<Response>;
}
