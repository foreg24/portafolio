/**
 * ¿Hay WebGL acelerado por la tarjeta gráfica?
 *
 * Se pide el contexto con `failIfMajorPerformanceCaveat`: si el navegador solo podría dibujar por
 * software (SwiftShader, llvmpipe… sin GPU), devuelve null al instante, sin arrancar el renderizador
 * por software (arrancarlo puede congelar la página uno o dos segundos). Con WebGL por software,
 * decenas de miles de partículas dejarían la página casi inmóvil: en ese caso el sitio funciona
 * solo con HTML y sugiere la versión simple.
 */
export function hasAcceleratedWebGL(): boolean {
  const canvas = document.createElement("canvas");
  const opts = { failIfMajorPerformanceCaveat: true } as WebGLContextAttributes;
  const gl = (canvas.getContext("webgl2", opts) || canvas.getContext("webgl", opts)) as WebGLRenderingContext | null;
  if (!gl) return false;
  // Por si el navegador no respeta la opción: el nombre del renderizador delata el software
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const renderer = String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  return !/swiftshader|llvmpipe|softpipe|software|basic render/i.test(renderer);
}
