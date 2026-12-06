import { initialsIcon } from "@/lib/og";

/** Favicon con las iniciales "JF". */
export const size = { width: 64, height: 64 };
export const contentType = "image/png";

export default function Icon() {
  return initialsIcon(64);
}
