/**
 * Interruptores de diagnóstico por URL (p. ej. ?nohud): sirven para medir cuánto cuesta cada parte.
 * Sin parámetros no cambian nada.
 */
export const diag = (flag: string) => typeof window !== "undefined" && new URLSearchParams(window.location.search).has(flag);
