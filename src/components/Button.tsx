"use client";

import Link from "next/link";
import { motion, useReducedMotion, useSpring } from "framer-motion";
import { useRef, type ComponentProps, type PointerEvent, type ReactNode } from "react";
import { FINE_POINTER, useMediaQuery } from "@/lib/useMediaQuery";

type Variant = "primary" | "secondary";

const base =
  "inline-flex items-center justify-center gap-2 rounded-pill px-6 py-3 text-[17px] font-medium " +
  "transition-[background-color,color,border-color,opacity] duration-300 ease-out-soft " +
  "disabled:pointer-events-none disabled:opacity-40";

const variants: Record<Variant, string> = {
  primary: "bg-accent-fill text-on-accent hover:opacity-85",
  secondary: "border border-accent text-accent hover:bg-accent-fill hover:border-accent-fill hover:text-on-accent",
};

type CommonProps = { variant?: Variant; children: ReactNode; className?: string };
type ButtonAsLink = CommonProps & { href: string } & Omit<ComponentProps<typeof Link>, "href" | "className">;
type ButtonAsButton = CommonProps & { href?: undefined } & Omit<ComponentProps<"button">, "className">;

/** Botón en forma de píldora. Con `href` se renderiza como enlace. Se acerca levemente al cursor. */
export function Button(props: ButtonAsLink | ButtonAsButton) {
  const { variant = "primary", className = "", children } = props;
  const classes = `${base} ${variants[variant]} ${className}`;

  let inner: ReactNode;
  if (props.href !== undefined) {
    const { variant: _v, className: _c, children: _ch, href, ...rest } = props;
    const external = /^(https?:|mailto:)/.test(href);
    // Archivos (p. ej. el PDF de la hoja de vida): enlace normal, sin navegación del router
    const file = /\.(pdf|zip)$/i.test(href);
    inner = file ? (
      <a href={href} className={classes} {...(rest as ComponentProps<"a">)}>
        {children}
      </a>
    ) : (
      <Link
        href={href}
        className={classes}
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        {...rest}
      >
        {children}
      </Link>
    );
  } else {
    const { variant: _v, className: _c, children: _ch, ...rest } = props;
    inner = (
      <button type="button" className={classes} {...rest}>
        {children}
      </button>
    );
  }

  return <Magnetic>{inner}</Magnetic>;
}

/** Desplaza su contenido unos píxeles hacia el cursor cuando se acerca. Solo con ratón. */
function Magnetic({ children, strength = 0.22 }: { children: ReactNode; strength?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduceMotion = useReducedMotion();
  const finePointer = useMediaQuery(FINE_POINTER);
  const spring = { stiffness: 220, damping: 18, mass: 0.5 };
  const x = useSpring(0, spring);
  const y = useSpring(0, spring);

  if (reduceMotion || !finePointer) return <span className="inline-flex">{children}</span>;

  const onMove = (e: PointerEvent<HTMLSpanElement>) => {
    const r = ref.current!.getBoundingClientRect();
    x.set((e.clientX - (r.left + r.width / 2)) * strength);
    y.set((e.clientY - (r.top + r.height / 2)) * strength);
  };
  const reset = () => {
    x.set(0);
    y.set(0);
  };

  return (
    // El área de captura se extiende 16px alrededor del botón para que "atraiga" antes de tocarlo.
    <span ref={ref} className="-m-4 inline-flex p-4" onPointerMove={onMove} onPointerLeave={reset}>
      <motion.span className="inline-flex" style={{ x, y }}>
        {children}
      </motion.span>
    </span>
  );
}
