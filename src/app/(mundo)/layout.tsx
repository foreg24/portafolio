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
  return (
    <>
      {/* Bloquea el scroll mientras carga (el Loader lo quita). Va en línea para que actúe antes de hidratar. */}
      <script dangerouslySetInnerHTML={{ __html: "document.documentElement.dataset.loading=''" }} />
      {/* Sin JavaScript: no hay pantalla de carga ni bloqueo de scroll */}
      <noscript>
        <style>{`[data-loader]{display:none!important}[data-nav]{visibility:visible!important;opacity:1!important}`}</style>
      </noscript>
      <GlassFilter />
      <Loader />
      <World />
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
