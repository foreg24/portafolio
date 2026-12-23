import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { site } from "@/content";
import { baseUrl } from "@/lib/url";
import "lenis/dist/lenis.css";
import "./globals.css";
import { PageVeil } from "@/components/PageVeil";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const mono = JetBrains_Mono({
  variable: "--font-mono-face",
  subsets: ["latin"],
  weight: ["300", "400"],
  display: "swap",
});

const ogTitle = `${site.name} · Portafolio`;
const ogDescription = "Ingeniería de Software · Web, datos e IA. Proyectos con datos satelitales de la NASA, IA aplicada y plataformas web para problemas reales.";

export const metadata: Metadata = {
  metadataBase: new URL(baseUrl),
  title: ogTitle,
  description: site.description,
  applicationName: site.shortName,
  authors: [{ name: site.name, url: "https://github.com/foreg24" }],
  creator: site.name,
  alternates: { canonical: "/" },
  // Google Search Console: el código se pone en site.googleVerification (content.ts)
  ...(site.googleVerification ? { verification: { google: site.googleVerification } } : {}),
  openGraph: {
    title: ogTitle,
    description: ogDescription,
    url: "/",
    siteName: site.shortName,
    locale: site.locale,
    type: "website",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: `${site.shortName}: Ingeniería de Software · Web, datos e IA` }],
  },
  twitter: {
    card: "summary_large_image",
    title: ogTitle,
    description: ogDescription,
    images: ["/og.png"],
  },
};

export const viewport: Viewport = {
  themeColor: "#000000",
};

/**
 * Raíz mínima (fuentes y metadatos). La experiencia 3D vive en app/(mundo)/layout.tsx;
 * la hoja de vida (/cv) no carga nada de eso.
 */
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // suppressHydrationWarning: el script de carga marca <html data-loading> antes de hidratar
    <html lang="es" className={`${inter.variable} ${mono.variable}`} suppressHydrationWarning>
      <body>
        {/* Inicio: bloquea el scroll mientras carga (el Loader lo quita). En línea, para que actúe antes
            de hidratar. Al llegar al inicio navegando desde otra página, lo pone el propio Loader. */}
        <script dangerouslySetInnerHTML={{ __html: "if(location.pathname==='/')document.documentElement.dataset.loading=''" }} />
        {children}
        <PageVeil />
      </body>
    </html>
  );
}
