import { ImageResponse } from "next/og";

/*
 * Imágenes generadas con next/og (Satori): la de Open Graph / Twitter (1200 × 630) y los iconos.
 * Estética del sitio: negro, niebla azul, partículas, Inter en el titular y JetBrains Mono en las etiquetas.
 */

export const OG_SIZE = { width: 1200, height: 630 };

/** Descarga una fuente de Google Fonts solo con los caracteres que se usan (en el build). */
async function googleFont(family: string, weight: number, text: string): Promise<ArrayBuffer | null> {
  try {
    const url = `https://fonts.googleapis.com/css2?family=${family.replace(/ /g, "+")}:wght@${weight}&text=${encodeURIComponent(text)}`;
    const css = await (await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" } })).text();
    const src = css.match(/src: url\((.+?)\) format\('(?:opentype|truetype|woff)'\)/)?.[1];
    if (!src) return null;
    return await (await fetch(src)).arrayBuffer();
  } catch {
    // Sin red: Satori usa su fuente por defecto
    return null;
  }
}

async function fonts(display: string, mono: string) {
  const [inter, jet] = await Promise.all([
    display ? googleFont("Inter", 700, display) : null,
    mono ? googleFont("JetBrains Mono", 400, mono) : null,
  ]);
  return [
    ...(inter ? [{ name: "Inter", data: inter, weight: 700 as const, style: "normal" as const }] : []),
    ...(jet ? [{ name: "JetBrains Mono", data: jet, weight: 400 as const, style: "normal" as const }] : []),
  ];
}

/** Partículas deterministas (mismo resultado en cada build) en un anillo con polvo alrededor. */
function particles(cx: number, cy: number, r: number, count: number, seed = 1) {
  let s = seed;
  const rnd = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  return Array.from({ length: count }, (_, i) => {
    const ring = i % 3 !== 0;
    const a = rnd() * Math.PI * 2;
    const rr = ring ? r * (1 + (rnd() - 0.5) * 0.06) : r * (0.2 + rnd() * 1.5);
    const tilt = ring ? 0.38 : 1;
    const size = 1.5 + rnd() * 2.5;
    const blue = rnd() > 0.7;
    return {
      x: cx + Math.cos(a) * rr,
      y: cy + Math.sin(a) * rr * tilt,
      size,
      color: blue ? "rgba(92,178,255,0.95)" : `rgba(230,240,255,${(0.35 + rnd() * 0.6).toFixed(2)})`,
    };
  });
}

/** Imagen de Open Graph: etiqueta en mono, titular grande, subtítulo y la firma del sitio. */
export async function ogImage({ eyebrow, title, subtitle, seed = 7 }: { eyebrow: string; title: string; subtitle: string; seed?: number }) {
  const dots = particles(930, 300, 190, 520, seed);
  const footer = "Jesús Forero · Portafolio";
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          background: "#000",
          backgroundImage:
            "radial-gradient(ellipse 60% 70% at 80% 45%, rgba(20,60,110,0.75) 0%, rgba(4,18,31,0.6) 45%, rgba(0,0,0,0) 75%), radial-gradient(ellipse 70% 50% at 10% 110%, rgba(10,40,80,0.6) 0%, rgba(0,0,0,0) 70%)",
          color: "#f5f5f7",
          fontFamily: "Inter",
        }}
      >
        {dots.map((d, i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              left: d.x,
              top: d.y,
              width: d.size,
              height: d.size,
              borderRadius: 999,
              background: d.color,
            }}
          />
        ))}
        {/* Núcleo brillante de la figura */}
        <div
          style={{
            position: "absolute",
            left: 930 - 70,
            top: 300 - 70,
            width: 140,
            height: 140,
            borderRadius: 999,
            backgroundImage: "radial-gradient(circle, rgba(200,230,255,0.9) 0%, rgba(41,151,255,0.35) 35%, rgba(0,0,0,0) 70%)",
          }}
        />
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 80px", width: 760 }}>
          <div style={{ fontFamily: "JetBrains Mono", fontSize: 22, letterSpacing: 4, color: "#5cb2ff", textTransform: "uppercase" }}>
            {eyebrow}
          </div>
          <div style={{ fontSize: title.length > 20 ? 72 : 96, lineHeight: 1.02, letterSpacing: -3, marginTop: 22, fontWeight: 700 }}>
            {title}
          </div>
          <div style={{ fontSize: 30, lineHeight: 1.35, marginTop: 26, color: "rgba(245,245,247,0.78)", fontWeight: 700 }}>
            {subtitle}
          </div>
        </div>
        <div
          style={{
            position: "absolute",
            left: 80,
            bottom: 48,
            fontFamily: "JetBrains Mono",
            fontSize: 18,
            letterSpacing: 3,
            color: "rgba(245,245,247,0.6)",
            textTransform: "uppercase",
          }}
        >
          {footer}
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts: await fonts(title + subtitle, (eyebrow + footer).toUpperCase()) },
  );
}

/** Icono con las iniciales "JF": cuadrado negro redondeado, letras blancas y el punto azul del sitio. */
export async function initialsIcon(size: number) {
  const radius = Math.round(size * 0.22);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#000",
          backgroundImage: "radial-gradient(circle at 50% 120%, rgba(41,151,255,0.45) 0%, rgba(0,0,0,0) 70%)",
          borderRadius: radius,
          color: "#f5f5f7",
          fontFamily: "Inter",
          fontSize: Math.round(size * 0.5),
          fontWeight: 700,
          letterSpacing: -size * 0.03,
          position: "relative",
        }}
      >
        JF
        <div
          style={{
            position: "absolute",
            right: Math.round(size * 0.16),
            bottom: Math.round(size * 0.2),
            width: Math.max(2, Math.round(size * 0.09)),
            height: Math.max(2, Math.round(size * 0.09)),
            borderRadius: 999,
            background: "#2997ff",
          }}
        />
      </div>
    ),
    { width: size, height: size, fonts: await fonts("JF", "") },
  );
}
