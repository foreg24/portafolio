import fs from "node:fs";
import path from "node:path";
import { about } from "@/content";
import { CustomCursor } from "@/components/CustomCursor";
import { GlassFilter } from "@/components/GlassFilter";
import { Hud } from "@/components/hud/Hud";
import { SimpleVersionNotice } from "@/components/hud/SimpleVersionNotice";
import { Loader } from "@/components/Loader";
import { Nav } from "@/components/Nav";
import { SmoothScroll } from "@/components/SmoothScroll";
import { World } from "@/components/world/World";

/** La experiencia inmersiva: carga, mundo 3D, scroll suave, barra, HUD y cursor. */
export default function WorldLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // La foto de "Sobre mí" solo se pide si existe (si no, la escena usa una silueta de marcador)
  const photo = fs.existsSync(path.join(process.cwd(), "public", about.photo)) ? about.photo : undefined;
  return (
    <>
      {/* Sin JavaScript: no hay pantalla de carga ni bloqueo de scroll */}
      <noscript>
        <style>{`[data-loader]{display:none!important}[data-nav]{visibility:visible!important;opacity:1!important}`}</style>
      </noscript>
      <GlassFilter />
      <Loader />
      <World photo={photo} />
      <SmoothScroll>
        <Nav />
        <Hud />
        <main>{children}</main>
      </SmoothScroll>
      <SimpleVersionNotice />
      <CustomCursor />
    </>
  );
}
