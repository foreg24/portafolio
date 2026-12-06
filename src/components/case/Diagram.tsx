import type { DiagramStep } from "@/content";

/**
 * Diagrama de arquitectura en HTML + SVG: columnas (etapas) unidas por flechas.
 * En escritorio fluye de izquierda a derecha; en móvil, de arriba abajo.
 * Las etapas con varios nodos los apilan (trabajan en paralelo).
 */
export function Diagram({ steps, label }: { steps: DiagramStep[]; label: string }) {
  return (
    <figure aria-label={label} className="relative">
      <ol className="flex flex-col items-stretch lg:flex-row lg:items-stretch">
        {steps.map((step, i) => (
          <li key={step.label} className="flex flex-col lg:min-w-0 lg:flex-1 lg:flex-row">
            <div className="flex min-w-0 flex-1 flex-col">
              <p className="mb-2.5 font-mono text-[10.5px] uppercase tracking-[0.16em] text-fg/60">
                <span className="text-accent">{String(i + 1).padStart(2, "0")}</span> · {step.label}
              </p>
              <div className="flex flex-1 flex-col gap-2.5">
                {step.nodes.map((node) => (
                  <div
                    key={node.title}
                    className="flex flex-1 flex-col justify-center rounded-2xl border border-fg/15 bg-[#0b0d12]/85 px-4 py-3.5 backdrop-blur-sm"
                  >
                    <p className="text-[15px] font-semibold leading-tight text-fg">{node.title}</p>
                    {node.caption && <p className="mt-1 text-[13px] leading-snug text-fg/70">{node.caption}</p>}
                  </div>
                ))}
              </div>
            </div>
            {i < steps.length - 1 && <Arrow />}
          </li>
        ))}
      </ol>
    </figure>
  );
}

/** Flecha entre etapas: horizontal en escritorio, vertical en móvil. */
function Arrow() {
  return (
    <div aria-hidden="true" className="flex shrink-0 items-center justify-center py-2 text-accent/80 lg:w-9 lg:px-1 lg:pt-7 lg:pb-0">
      <svg viewBox="0 0 24 24" className="size-5 rotate-90 lg:rotate-0" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M2 12h18M14 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}
