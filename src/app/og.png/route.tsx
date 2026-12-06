import { hero } from "@/content";
import { ogImage } from "@/lib/og";

/** /og.png: imagen para compartir el portafolio (Open Graph y Twitter), 1200 × 630. Se genera en el build. */
export const dynamic = "force-static";

export async function GET() {
  return ogImage({
    eyebrow: "Portafolio · Neiva, Colombia",
    title: hero.title,
    subtitle: "Ingeniería de Software · Web, datos e IA",
  });
}
