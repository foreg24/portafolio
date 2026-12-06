import { Button } from "@/components/Button";
import { Reveal } from "@/components/Reveal";
import { Scramble } from "@/components/hud/Scramble";
import { Section } from "@/components/Section";
import { TransitionButton } from "@/components/TransitionLink";
import { caseFor, caseSection, projectsSection, type Project } from "@/content";
import { motionTokens } from "@/lib/motion";

/** Capítulo de un proyecto. El texto va a un lado; el elemento 3D del capítulo, al otro. */
export function ProjectChapter({ project, index, side }: { project: Project; index: number; side: "left" | "right" }) {
  const s = motionTokens.stagger;
  // Nombres largos con un tamaño menor: así no pasan de 2 líneas en escritorio
  const titleSize = project.name.length > 18 ? "text-headline" : "text-hero";
  const study = caseFor(project.slug);

  return (
    <Section id={project.slug} chapter figureSpace>
      <div data-text-block="" className={`scrim max-w-xl ${side === "right" ? "md:ml-auto" : ""}`}>
        <Reveal>
          <Scramble
            as="p"
            className="font-mono text-xs uppercase tracking-[0.2em] text-accent"
            text={`${projectsSection.eyebrow} ${String(index + 1).padStart(2, "0")} · ${project.year}`}
          />
        </Reveal>
        <Reveal delay={s}>
          <Scramble as="h2" className={`mt-5 ${titleSize}`} text={project.name} />
        </Reveal>
        <Reveal delay={s * 2}>
          <p className="mt-5 text-title text-fg/90">{project.tagline}</p>
        </Reveal>
        <Reveal delay={s * 3}>
          <p className="mt-5 text-lead text-muted">{project.description}</p>
        </Reveal>
        <Reveal delay={s * 4}>
          <ul className="mt-8 flex flex-wrap gap-2" aria-label="Tecnologías">
            {project.tags.map((tag) => (
              <li key={tag} className="rounded-pill border border-line/80 bg-bg/40 px-4 py-1.5 text-[13px] text-fg/80">
                {tag}
              </li>
            ))}
          </ul>
        </Reveal>
        <Reveal delay={s * 5} className="mt-10 flex flex-wrap items-center gap-4">
          {project.links.map((link, i) => (
            <Button key={link.href} href={link.href} variant={i === 0 ? "primary" : "secondary"}>
              {link.label}
            </Button>
          ))}
          {study && (
            // Al volver del caso, el portafolio aparece en este mismo capítulo
            <TransitionButton
              href={`/proyectos/${study.slug}`}
              returnSection={project.slug}
              variant={project.links.length ? "secondary" : "primary"}
            >
              {caseSection.explore} <span aria-hidden="true">→</span>
            </TransitionButton>
          )}
          {project.note ? (
            // Fondo sólido oscuro: el azul de acento sobre él supera 4.5:1 aunque haya partículas detrás
            <span className="rounded-pill border border-accent/60 bg-[#06101c] px-4 py-1.5 font-mono text-xs font-medium uppercase tracking-[0.14em] text-[#5cb2ff]">
              {project.note}
            </span>
          ) : (
            project.private && <span className="text-sm text-muted">{projectsSection.privateLabel}</span>
          )}
        </Reveal>
      </div>
    </Section>
  );
}
