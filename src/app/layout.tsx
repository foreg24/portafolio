import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { site } from "@/content";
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

export const metadata: Metadata = {
  title: `${site.name} · Portafolio`,
  description: site.description,
  openGraph: {
    title: site.name,
    description: site.description,
    locale: site.locale,
    type: "website",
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
