import type { MetadataRoute } from "next";
import { cases } from "@/content";
import { baseUrl } from "@/lib/url";

/** sitemap.xml: el portafolio, la hoja de vida y los casos de estudio. */
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: `${baseUrl}/`, lastModified: now, changeFrequency: "monthly", priority: 1 },
    { url: `${baseUrl}/cv`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    ...cases.map((c) => ({
      url: `${baseUrl}/proyectos/${c.slug}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];
}
