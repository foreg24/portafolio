/**
 * Velo negro de las transiciones entre páginas (ver lib/transition). Vive en el layout raíz,
 * así que sigue en pantalla mientras cambia la ruta. En reposo es transparente y no bloquea nada.
 */
export function PageVeil() {
  return (
    <div
      id="page-veil"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[96] bg-black opacity-0"
    />
  );
}
