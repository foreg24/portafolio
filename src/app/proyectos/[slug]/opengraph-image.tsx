import { cases, projects } from "@/content";
import { OG_SIZE, ogImage } from "@/lib/og";

/** Imagen para compartir cada caso de estudio, con el nombre del proyecto. */
export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Caso de estudio";

export function generateStaticParams() {
  return cases.map((c) => ({ slug: c.slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const study = cases.find((c) => c.slug === slug);
  const project = projects.find((p) => p.slug === study?.project);
  return ogImage({
    eyebrow: `Caso de estudio · ${study?.label ?? ""}`,
    title: project?.name ?? "Caso de estudio",
    subtitle: project?.tagline ?? "",
    seed: 11 + cases.findIndex((c) => c.slug === slug) * 7,
  });
}
