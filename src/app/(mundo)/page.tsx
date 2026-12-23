import { AboutChapter } from "@/components/AboutChapter";
import { Contact } from "@/components/Contact";
import { Hero } from "@/components/Hero";
import { Manifesto } from "@/components/Manifesto";
import { ProjectChapter } from "@/components/ProjectChapter";
import { Skills } from "@/components/Skills";
import { Stats } from "@/components/Stats";
import { chapters, projects } from "@/content";
import { JsonLd, personJsonLd } from "@/lib/jsonld";

/*
 * Cada sección es un capítulo del mundo 3D (ver `chapters` en content.ts).
 * El orden de aquí debe coincidir con el de los capítulos.
 */
export default function Home() {
  return (
    <>
      <JsonLd data={personJsonLd} />
      <Hero />
      <Manifesto />
      <AboutChapter />
      <Stats />
      {projects.map((project, i) => {
        const side = chapters.find((c) => c.sectionId === project.slug)?.textSide ?? "left";
        return <ProjectChapter key={project.slug} project={project} index={i} side={side} />;
      })}
      <Skills />
      <Contact />
    </>
  );
}
