import { site } from "@/content";

/**
 * URL pública del sitio (para Open Graph, sitemap y robots).
 * 1) site.url en content.ts; 2) en Vercel, el dominio de producción del proyecto; 3) local.
 */
export const baseUrl = (
  site.url ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000")
).replace(/\/$/, "");
