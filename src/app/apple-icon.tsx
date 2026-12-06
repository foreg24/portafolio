import { initialsIcon } from "@/lib/og";

/** Icono para la pantalla de inicio de iOS (apple-touch-icon). */
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return initialsIcon(180);
}
