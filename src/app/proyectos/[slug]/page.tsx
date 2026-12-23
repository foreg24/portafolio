import fs from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Button } from "@/components/Button";
import { Glass } from "@/components/Glass";
import { Reveal } from "@/components/Reveal";
import { TransitionButton, TransitionLink } from "@/components/TransitionLink";
import { CaseBackground } from "@/components/case/CaseBackground";
import { Diagram } from "@/components/case/Diagram";
import { caseSection, cases, chapters, isUnwritten, projects, site } from "@/content";
import { JsonLd, caseJsonLd } from "@/lib/jsonld";

const DEV = process.env.NODE_ENV !== "production";

export const dynamicParams = false;
export function generateStaticParams() {
  return cases.map((c) => ({ slug: c.slug }));
}

type Params = { params: Promise<{ slug: string }> };

function load(slug: string) {
  const study = cases.find((c) => c.slug === slug);
  const project = study && projects.find((p) => p.slug === study.project);
  if (!study || !project) return null;
  return { study, project };
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const data = load((await params).slug);
  if (!data) return {};
  const title = `${data.project.name} · Caso de estudio · ${site.shortName}`;
  const description = `${data.project.tagline} ${data.study.problem.split(". ")[0]}.`;
  // La imagen la genera opengraph-image.tsx (con el nombre del proyecto) y Next la enlaza sola
  return {
    title,
    description,
    alternates: { canonical: `/proyectos/${data.study.slug}` },
    openGraph: { title, description, type: "article", url: `/proyectos/${data.study.slug}`, siteName: site.shortName, locale: site.locale },
    twitter: { card: "summary_large_image", title, description },
  };
}

/** Aclara un color #rrggbb (para la niebla del fondo). */
function lighten(hex: string, k: number) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number) => Math.min(255, Math.round(v * k));
  return `rgb(${c((n >> 16) & 255)} ${c((n >> 8) & 255)} ${c(n & 255)})`;
}

function Block({ index, title, children }: { index: number; title: string; children: ReactNode }) {
  return (
    <section className="border-t border-fg/10 py-16 sm:py-20">
      <Reveal>
        <h2 className="font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-fg/60">
          <span className="text-accent">{String(index).padStart(2, "0")}</span> · {title}
        </h2>
      </Reveal>
      <div className="mt-8">{children}</div>
    </section>
  );
}

/** Caso de estudio de un proyecto: portada, problema, solución, arquitectura, tecnologías y aprendizajes. */
export default async function CasePage({ params }: Params) {
  const { slug } = await params;
  const data = load(slug);
  if (!data) notFound();
  const { study, project } = data;

  const i = cases.indexOf(study);
  const next = cases[(i + 1) % cases.length];
  const nextProject = projects.find((p) => p.slug === next.project)!;
  const image = `/proyectos/${study.slug}.png`;
  const hasImage = fs.existsSync(path.join(process.cwd(), "public", image));
  const fog = chapters.find((c) => c.sectionId === project.slug)?.fog ?? "#04121f";
  const showLearned = !isUnwritten(study.learned) || DEV;

  let n = 0;
  return (
    <div className="relative min-h-screen overflow-x-clip">
      <JsonLd data={caseJsonLd(study, project)} />
      {/* Niebla: degradado fijo con el tono del capítulo del proyecto, detrás de las partículas */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-20"
        style={{
          background: `radial-gradient(110% 70% at 85% 0%, ${lighten(fog, 2.4)} 0%, transparent 60%), radial-gradient(90% 60% at 0% 100%, ${lighten(fog, 1.8)} 0%, transparent 65%), #000`,
        }}
      />
      <CaseBackground project={project.slug} hasImage={hasImage} />

      {/* Barra superior: volver al portafolio (al capítulo de este proyecto) */}
      <header className="fixed inset-x-0 top-3 z-50 flex justify-center px-4 sm:top-5">
        <Glass as="nav" aria-label="Caso de estudio" className="w-full max-w-5xl rounded-pill">
          <div className="flex h-[var(--nav-height)] items-center justify-between gap-6 px-5">
            <TransitionLink href="/" returnSection={project.slug} className="text-sm font-medium text-fg/85 transition-colors hover:text-fg">
              <span aria-hidden="true">←</span> {caseSection.back}
            </TransitionLink>
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-fg/60">
              Caso {String(i + 1).padStart(2, "0")} / {String(cases.length).padStart(2, "0")}
            </p>
          </div>
        </Glass>
      </header>

      <main className="mx-auto max-w-6xl px-6">
        {/* 1 · Portada */}
        <section className="grid min-h-svh items-center gap-10 pb-16 pt-28 md:grid-cols-[1.05fr_1fr] md:gap-14 md:pt-24">
          <div>
            <Reveal>
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#5cb2ff]">{study.label}</p>
            </Reveal>
            <Reveal delay={0.06}>
              <h1 className={`mt-5 ${project.name.length > 18 ? "text-headline" : "text-hero"}`}>{project.name}</h1>
            </Reveal>
            <Reveal delay={0.12}>
              <p className="mt-5 text-title text-fg/90">{project.tagline}</p>
            </Reveal>
            <Reveal delay={0.18}>
              <p className="mt-5 max-w-xl text-lead text-muted">{project.description}</p>
            </Reveal>
          </div>
          <Reveal delay={0.1}>
            {/* Marco de la portada: la foto del proyecto si existe; si no, la figura de partículas */}
            <div
              id="case-visual"
              className="relative aspect-[4/3] overflow-hidden rounded-[28px] border border-fg/10"
              // Las partículas van por debajo (canvas fijo): el brillo se suma con "screen" en vez de taparlas
              style={{
                mixBlendMode: hasImage ? "normal" : "screen",
                background: hasImage
                  ? "#000"
                  : `radial-gradient(70% 70% at 50% 45%, ${lighten(fog, 3.2)} 0%, ${lighten(fog, 1.2)} 55%, #000 100%)`,
              }}
            >
              {hasImage && (
                <Image src={image} alt={`Captura de ${project.name}`} fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" priority />
              )}
            </div>
          </Reveal>
        </section>

        {/* 2 · El problema */}
        <Block index={++n} title={caseSection.problem}>
          <Reveal>
            <p className="max-w-3xl text-[clamp(1.25rem,1.05rem+0.8vw,1.75rem)] font-medium leading-[1.4] tracking-[-0.01em] text-fg/90">
              {study.problem}
            </p>
          </Reveal>
        </Block>

        {/* 3 · La solución */}
        <Block index={++n} title={caseSection.solution}>
          <ul className="grid gap-4 sm:grid-cols-2 sm:gap-5">
            {study.solution.map((s, k) => (
              <li key={s.title}>
                <Reveal delay={k * 0.06} className="h-full">
                  <Glass spotlight className="h-full rounded-card [--glass-fill:rgb(18_20_24/0.78)]">
                    <div className="p-7 sm:p-8">
                      <h3 className="text-[19px] font-semibold tracking-[-0.01em] text-fg">{s.title}</h3>
                      <p className="mt-3 text-[15.5px] leading-relaxed text-fg/75">{s.text}</p>
                    </div>
                  </Glass>
                </Reveal>
              </li>
            ))}
          </ul>
        </Block>

        {/* 4 · Cómo funciona */}
        <Block index={++n} title={caseSection.how}>
          <Reveal>
            <p className="max-w-3xl text-lead text-fg/80">{study.how.summary}</p>
          </Reveal>
          <Reveal delay={0.08} className="mt-10">
            <Diagram steps={study.how.steps} label={`Arquitectura de ${project.name}`} />
          </Reveal>
          {project.private && <p className="mt-6 text-sm text-fg/70">{caseSection.privateNote}</p>}
        </Block>

        {/* 5 · Tecnologías */}
        <Block index={++n} title={caseSection.tech}>
          <dl className="grid gap-8 sm:grid-cols-3">
            {study.tech.map((g) => (
              <div key={g.group}>
                <dt className="text-[15px] font-semibold text-fg">{g.group}</dt>
                <dd className="mt-3">
                  <ul className="flex flex-wrap gap-2">
                    {g.items.map((t) => (
                      <li key={t} className="rounded-pill border border-fg/15 bg-black/40 px-3.5 py-1.5 text-[13.5px] text-fg/85">
                        {t}
                      </li>
                    ))}
                  </ul>
                </dd>
              </div>
            ))}
          </dl>
        </Block>

        {/* 6 · Lo que aprendí (en producción no se muestra hasta que se escriba) */}
        {showLearned && (
          <Block index={++n} title={caseSection.learned}>
            {isUnwritten(study.learned) ? (
              <mark className="rounded bg-amber-300/90 px-1.5 py-0.5 font-mono text-sm text-black">{study.learned}</mark>
            ) : (
              <p className="max-w-3xl text-lead text-fg/85">{study.learned}</p>
            )}
          </Block>
        )}

        {/* 7 · Enlaces y siguiente proyecto */}
        <section className="flex flex-wrap items-center gap-4 border-t border-fg/10 py-16 sm:py-20">
          {project.links.map((link, k) => (
            <Button key={link.href} href={link.href} variant={k === 0 ? "primary" : "secondary"}>
              {link.label}
            </Button>
          ))}
          <TransitionButton href={`/proyectos/${next.slug}`} variant={project.links.length ? "secondary" : "primary"}>
            {caseSection.next}: {nextProject.name} <span aria-hidden="true">→</span>
          </TransitionButton>
        </section>

        <footer className="pb-12 text-xs text-muted">
          © {new Date().getFullYear()} {site.name}
        </footer>
      </main>
    </div>
  );
}
