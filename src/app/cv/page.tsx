import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { cv, isPending, projects, publicEmail, site, skills, type CvItem } from "@/content";

export const metadata: Metadata = {
  title: `Hoja de vida · ${site.name}`,
  description: `Versión simple del portafolio de ${site.name}: experiencia, proyectos, educación y habilidades.`,
  alternates: { canonical: "/cv" },
};

const DEV = process.env.NODE_ENV !== "production";

/**
 * Texto con marcadores "[COMPLETAR: …]": en desarrollo se resaltan para encontrarlos;
 * en producción se omiten (nunca se publica un marcador).
 */
function T({ children }: { children?: string }) {
  if (!children) return null;
  if (!isPending(children)) return <>{children}</>;
  const parts = children.split(/(\[COMPLETAR[^\]]*\])/);
  return (
    <>
      {parts.map((part, i) =>
        isPending(part) ? (
          DEV ? (
            <mark key={i} className="rounded bg-amber-300/90 px-1 font-mono text-[0.8em] text-black">
              {part}
            </mark>
          ) : null
        ) : (
          part
        ),
      )}
    </>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="cv-section border-t border-line pt-8">
      <h2 className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-muted">{title}</h2>
      <div className="mt-6 space-y-7">{children}</div>
    </section>
  );
}

/** Descripción con un fragmento enlazado (item.linkText → item.url). */
function Linked({ item }: { item: CvItem }) {
  const text = item.description ?? "";
  const at = item.linkText ? text.indexOf(item.linkText) : -1;
  if (!item.url || at < 0) return <T>{text}</T>;
  return (
    <>
      {text.slice(0, at)}
      <a href={item.url} className="text-accent underline underline-offset-4 hover:decoration-2">
        {item.linkText}
      </a>
      {text.slice(at + item.linkText!.length)}
    </>
  );
}

function Item({ item }: { item: CvItem }) {
  const meta = [item.organization, item.period].filter(Boolean).join(" · ");
  return (
    <div className="cv-item">
      <h3 className="text-[17px] font-semibold tracking-[-0.01em]">
        {item.url && !item.linkText ? (
          <a href={item.url} className="underline decoration-line underline-offset-4 hover:decoration-fg">
            <T>{item.title}</T>
          </a>
        ) : (
          <T>{item.title}</T>
        )}
      </h3>
      {meta && (
        <p className="mt-1 text-[15px] text-muted">
          <T>{meta}</T>
        </p>
      )}
      {item.description && (
        <p className="mt-2 text-[15px] leading-relaxed text-fg/85">
          <Linked item={item} />
        </p>
      )}
    </div>
  );
}

/** Hoja de vida: versión simple, sin animaciones ni canvas, para verlo todo rápido (y para imprimir). */
export default function CvPage() {
  const email = publicEmail(cv.email);
  const cvProjects = projects.filter((p) => cv.projectSlugs.includes(p.slug));
  const links = [
    ...cv.links,
    ...(cv.portfolio ? [{ label: "Portafolio", href: cv.portfolio }] : []),
    ...(email ? [{ label: email, href: `mailto:${email}` }] : []),
  ];

  return (
    <div className="cv-root min-h-screen bg-bg text-fg">
      <main className="mx-auto max-w-3xl px-6 py-16 sm:py-24">
        {/* Encabezado */}
        <header>
          <h1 className="text-[clamp(2.25rem,1.6rem+2.6vw,3.25rem)] font-semibold leading-[1.05] tracking-[-0.02em]">{cv.name}</h1>
          <p className="mt-3 text-lg text-fg/85">
            {cv.role} · {cv.location}
          </p>
          <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-[15px]">
            {links.map((l) => (
              <li key={l.href}>
                <a href={l.href} className="text-accent underline-offset-4 hover:underline">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
          <div className="no-print mt-8 flex flex-wrap gap-3">
            <a
              href={cv.pdf}
              download
              className="inline-flex items-center rounded-pill bg-accent-fill px-5 py-2.5 text-[15px] font-medium text-on-accent hover:opacity-90"
            >
              Descargar hoja de vida (PDF)
            </a>
            <Link
              href="/"
              className="inline-flex items-center rounded-pill border border-line px-5 py-2.5 text-[15px] font-medium hover:border-fg/40"
            >
              Ver el portafolio completo
            </Link>
          </div>
        </header>

        <div className="mt-14 space-y-12">
          <Section title="Perfil">
            <p className="text-[17px] leading-relaxed text-fg/90">
              <T>{cv.profile}</T>
            </p>
          </Section>

          <Section title="Experiencia">
            {cv.experience.map((item) => (
              <Item key={item.title + item.organization} item={item} />
            ))}
          </Section>

          <Section title="Educación">
            {cv.education.map((item) => (
              <Item key={item.title} item={item} />
            ))}
          </Section>

          <Section title="Proyectos">
            {cvProjects.map((p) => (
              <div key={p.slug} className="cv-item">
                <h3 className="text-[17px] font-semibold tracking-[-0.01em]">
                  {p.name} <span className="font-normal text-muted">· {p.year}</span>
                </h3>
                {p.note && <p className="mt-1 text-[15px] text-muted">{p.note}</p>}
                <p className="mt-2 text-[15px] leading-relaxed text-fg/85">{p.description}</p>
                <p className="mt-1.5 text-[14px] text-muted">{p.tags.join(" · ")}</p>
                {p.links.length > 0 && (
                  <p className="mt-1.5 flex flex-wrap gap-x-4 text-[14px]">
                    {p.links.map((l) => (
                      <a key={l.href} href={l.href} className="text-accent underline-offset-4 hover:underline">
                        {l.label}
                      </a>
                    ))}
                  </p>
                )}
              </div>
            ))}
            {cv.extraProjects.map((item) => (
              <Item key={item.title} item={item} />
            ))}
          </Section>

          <Section title="Logros y eventos">
            {cv.achievements.map((item) => (
              <Item key={item.title} item={item} />
            ))}
          </Section>

          <Section title="Cursos">
            {cv.courses.map((item) => (
              <Item key={item.title} item={item} />
            ))}
          </Section>

          <Section title="Idiomas">
            <ul className="space-y-2 text-[15px]">
              {cv.languages.map((l) => (
                <li key={l.title}>
                  <span className="font-semibold">{l.title}</span> <span className="text-fg/85">· {l.description}</span>
                </li>
              ))}
            </ul>
          </Section>

          <Section title="Habilidades">
            <ul className="space-y-2 text-[15px]">
              {skills.map((s) => (
                <li key={s.area}>
                  <span className="font-semibold">{s.area}:</span> <span className="text-fg/85">{s.tools.join(" · ")}</span>
                </li>
              ))}
              <li>
                <span className="font-semibold">Otras:</span> <span className="text-fg/85">{cv.extraSkills.join(" · ")}</span>
              </li>
            </ul>
          </Section>

          <Section title="Referencias">
            <p className="text-[15px] text-fg/85">{cv.references}</p>
          </Section>
        </div>
      </main>
    </div>
  );
}
