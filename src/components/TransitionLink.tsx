"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ComponentProps, ReactNode } from "react";
import { Button } from "@/components/Button";
import { navigate, returnTo, shouldIntercept } from "@/lib/transition";

type Props = {
  href: string;
  children: ReactNode;
  /** Sección del portafolio a la que volver después (se guarda al salir). */
  returnSection?: string;
};

/** Enlace con la transición de página (fundido a negro y partículas que se dispersan). */
export function TransitionLink({ href, children, returnSection, ...rest }: Props & Omit<ComponentProps<typeof Link>, "href">) {
  const router = useRouter();
  return (
    <Link
      href={href}
      {...rest}
      onClick={(e) => {
        if (!shouldIntercept(e)) return;
        e.preventDefault();
        if (returnSection) returnTo.set(returnSection);
        navigate(router, href);
      }}
    >
      {children}
    </Link>
  );
}

/** Botón (píldora) con la transición de página. */
export function TransitionButton({
  href,
  children,
  returnSection,
  variant = "secondary",
}: Props & { variant?: "primary" | "secondary" }) {
  const router = useRouter();
  return (
    <Button
      href={href}
      variant={variant}
      onClick={(e) => {
        if (!shouldIntercept(e)) return;
        e.preventDefault();
        if (returnSection) returnTo.set(returnSection);
        navigate(router, href);
      }}
    >
      {children}
    </Button>
  );
}
