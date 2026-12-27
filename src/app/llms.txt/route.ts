import { cases, contact, cv, projects, publicEmail, site } from "@/content";
import { baseUrl } from "@/lib/url";

/** /llms.txt: resumen del sitio en Markdown para asistentes con IA (https://llmstxt.org). */
export const dynamic = "force-static";

export function GET() {
  const email = publicEmail(contact.email);
  const caseLinks = cases.map((c) => {
    const p = projects.find((x) => x.slug === c.project)!;
    return `- [${p.name}](${baseUrl}/proyectos/${c.slug}): ${p.tagline} ${p.description}`;
  });
  const body = [
    `# ${site.name}`,
    "",
    `> ${site.summary}`,
    "",
    `Portafolio personal: ${site.role}. Sitio en español.`,
    "",
    "## Hoja de vida",
    "",
    `- [Hoja de vida](${baseUrl}/cv): experiencia, educación, proyectos, logros y habilidades.`,
    `- [Hoja de vida en PDF](${baseUrl}${cv.pdf})`,
    "",
    "## Casos de estudio",
    "",
    ...caseLinks,
    "",
    "## Contacto",
    "",
    ...contact.links.map((l) => `- [${l.label}](${l.href})`),
    ...(email ? [`- Correo: ${email}`] : []),
    "",
  ].join("\n");
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
