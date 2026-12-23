import type { CaseStudy, Project } from "@/content";
import { site } from "@/content";
import { baseUrl } from "@/lib/url";

/*
 * Datos estructurados (schema.org en JSON-LD) para buscadores.
 * La persona tiene un @id fijo para que las páginas de caso la citen como autora.
 */

const personId = `${baseUrl}/#persona`;

const university = {
  "@type": "CollegeOrUniversity",
  name: "Universidad Surcolombiana",
  alternateName: "USCO",
  url: "https://www.usco.edu.co",
};

export const personJsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  "@id": personId,
  name: site.name,
  alternateName: site.shortName,
  jobTitle: "Estudiante de Ingeniería de Software",
  description: site.description,
  url: baseUrl,
  alumniOf: university,
  affiliation: university,
  address: { "@type": "PostalAddress", addressLocality: "Neiva", addressRegion: "Huila", addressCountry: "CO" },
  sameAs: ["https://github.com/foreg24", "https://www.linkedin.com/in/jesusdforero240608"],
};

/** Caso de estudio: obra creativa del autor. Los proyectos privados no publican enlaces externos. */
export function caseJsonLd(study: CaseStudy, project: Project) {
  const url = `${baseUrl}/proyectos/${study.slug}`;
  const links = project.private ? [] : project.links.map((l) => l.href);
  return {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    "@id": `${url}#proyecto`,
    name: project.name,
    headline: `${project.name}: ${project.tagline}`,
    description: project.description,
    abstract: study.problem,
    genre: study.label,
    keywords: project.tags.join(", "),
    dateCreated: project.year,
    inLanguage: "es",
    url,
    image: `${url}/opengraph-image`,
    author: { "@type": "Person", "@id": personId, name: site.name, url: baseUrl },
    ...(links.length ? { sameAs: links } : {}),
  };
}

/** Inserta el JSON-LD en el HTML del servidor (escapa "<" para no cerrar el script). */
export function JsonLd({ data }: { data: object }) {
  return (
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />
  );
}
