import type { MetadataRoute } from "next";
import { baseUrl } from "@/lib/url";

/** Buscadores y asistentes con IA permitidos explícitamente (además de la regla general). */
const crawlers = [
  "Googlebot",
  "Bingbot",
  "OAI-SearchBot",
  "GPTBot",
  "ChatGPT-User",
  "Claude-SearchBot",
  "ClaudeBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
];

/** robots.txt: todo el sitio es público. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [...crawlers.map((userAgent) => ({ userAgent, allow: "/" })), { userAgent: "*", allow: "/" }],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}
