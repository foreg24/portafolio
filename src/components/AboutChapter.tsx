import { Reveal } from "@/components/Reveal";
import { Scramble } from "@/components/hud/Scramble";
import { Section } from "@/components/Section";
import { about } from "@/content";
import { motionTokens } from "@/lib/motion";

/**
 * Capítulo "Sobre mí". La foto vive en la escena 3D (PortraitScene): se forma con partículas y se
 * resuelve en la foto real. Aquí solo va el texto, al lado opuesto (en móvil, debajo de la foto).
 */
export function AboutChapter() {
  const s = motionTokens.stagger;
  const [intro, ...rest] = about.paragraphs;
  return (
    <Section id={about.id} chapter figureSpace>
      <div data-text-block="" className="scrim max-w-xl">
        <Reveal>
          <Scramble as="p" className="font-mono text-xs uppercase tracking-[0.2em] text-accent" text={about.eyebrow} />
        </Reveal>
        <Reveal delay={s}>
          <Scramble as="h2" className="mt-5 text-display" text={about.title} />
        </Reveal>
        <Reveal delay={s * 2}>
          <p className="mt-6 text-lead text-fg/90">{intro}</p>
        </Reveal>
        {rest.map((paragraph, i) => (
          <Reveal key={i} delay={s * (3 + i)}>
            <p className="mt-5 text-lead text-muted">{paragraph}</p>
          </Reveal>
        ))}
      </div>
    </Section>
  );
}
