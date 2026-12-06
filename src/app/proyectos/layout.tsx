import { CustomCursor } from "@/components/CustomCursor";

/** Casos de estudio: páginas sobrias, sin el mundo 3D (solo un fondo ligero, ver CaseBackground). */
export default function CasesLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      {children}
      <CustomCursor />
    </>
  );
}
