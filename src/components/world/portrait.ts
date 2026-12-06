import type { PortraitImage } from "./shapes";

export type Portrait = {
  /** Imagen para la textura del plano 3D. */
  source: HTMLImageElement | HTMLCanvasElement;
  /** Píxeles (reducidos) para muestrear las partículas. */
  pixels: PortraitImage;
  /** Ancho / alto. */
  aspect: number;
  placeholder: boolean;
};

/** Silueta de marcador (cabeza y hombros) mientras no exista la foto real. */
function placeholderSilhouette(): HTMLCanvasElement {
  const W = 400, H = 520;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  // Lienzo en CPU: luego se leen sus píxeles (desde un lienzo en GPU, esa lectura bloquea)
  const g = c.getContext("2d", { willReadFrequently: true })!;
  // Luz lateral fría: más clara a la izquierda, borde azul a la derecha
  const fill = g.createLinearGradient(0, 0, W, 0);
  fill.addColorStop(0, "#c9d6e6");
  fill.addColorStop(0.55, "#7f93ab");
  fill.addColorStop(1, "#3c5f86");
  g.fillStyle = fill;
  // Hombros y torso
  g.beginPath();
  g.moveTo(20, H);
  g.bezierCurveTo(30, 360, 110, 330, 160, 318);
  g.lineTo(240, 318);
  g.bezierCurveTo(290, 330, 370, 360, 380, H);
  g.closePath();
  g.fill();
  // Cuello
  g.fillRect(168, 250, 64, 80);
  // Cabeza
  g.beginPath();
  g.ellipse(200, 175, 86, 108, 0, 0, Math.PI * 2);
  g.fill();
  // Sombra interior suave para dar volumen
  const shade = g.createRadialGradient(150, 150, 20, 210, 220, 260);
  shade.addColorStop(0, "rgba(255,255,255,0.18)");
  shade.addColorStop(1, "rgba(0,0,0,0.25)");
  g.globalCompositeOperation = "source-atop";
  g.fillStyle = shade;
  g.fillRect(0, 0, W, H);
  return c;
}

function readPixels(src: HTMLImageElement | HTMLCanvasElement, maxH = 240): PortraitImage {
  const w0 = src instanceof HTMLImageElement ? src.naturalWidth : src.width;
  const h0 = src instanceof HTMLImageElement ? src.naturalHeight : src.height;
  const k = Math.min(1, maxH / h0);
  const width = Math.max(1, Math.round(w0 * k));
  const height = Math.max(1, Math.round(h0 * k));
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.drawImage(src, 0, 0, width, height);
  return { data: g.getImageData(0, 0, width, height).data, width, height };
}

export function loadPortrait(url: string): Promise<Portrait> {
  return new Promise((resolve) => {
    const fallback = () => {
      const source = placeholderSilhouette();
      resolve({ source, pixels: readPixels(source), aspect: source.width / source.height, placeholder: true });
    };
    // Sin foto (todavía no existe en /public): silueta de marcador, sin pedir nada al servidor
    if (!url) return fallback();
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      if (!img.naturalWidth) return fallback();
      resolve({ source: img, pixels: readPixels(img), aspect: img.naturalWidth / img.naturalHeight, placeholder: false });
    };
    img.onerror = fallback;
    img.src = url;
  });
}
