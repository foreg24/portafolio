import { Button } from "@/components/Button";
import { Reveal } from "@/components/Reveal";
import { Scramble } from "@/components/hud/Scramble";
import { contact, cv, publicEmail, site } from "@/content";
import { motionTokens } from "@/lib/motion";

/**
 * Último capítulo. Ocupa la pantalla completa, así la cámara llega a su punto justo al final del scroll.
 * El contenido va en la mitad inferior: arriba, el nombre dibujado con partículas.
 */
export function Contact() {
  const s = motionTokens.stagger;
  // Sin correo real (vacío o marcador "[CORREO]") no se muestra el botón
  const email = publicEmail(contact.email);
  return (
    <section id="contacto" className="flex min-h-svh flex-col justify-end px-6 pb-16 pt-[48svh] text-center">
      <div data-text-block="" className="scrim mx-auto">
      <Reveal>
        <Scramble as="h2" className="text-hero" text={contact.title} />
      </Reveal>
      <Reveal delay={s}>
        <p className="mx-auto mt-6 max-w-xl text-lead text-muted">{contact.subtitle}</p>
      </Reveal>
      <Reveal delay={s * 2} className="mt-10 flex flex-wrap items-center justify-center gap-4">
        {email && <Button href={`mailto:${email}`}>{email}</Button>}
        {contact.links.map((link, i) => (
          <Button key={link.href} href={link.href} variant={i === 0 && !email ? "primary" : "secondary"}>
            {link.label}
          </Button>
        ))}
        <Button href={cv.pdf} variant="secondary" download>
          Descargar CV
        </Button>
      </Reveal>
      </div>
      {/* Resumen factual: texto real en el HTML del servidor (buscadores y asistentes con IA) */}
      <p className="mx-auto mt-16 max-w-2xl text-xs leading-relaxed text-muted">{site.summary}</p>
      <p className="mt-4 text-xs text-muted">
        © {new Date().getFullYear()} {site.name}
      </p>
    </section>
  );
}
