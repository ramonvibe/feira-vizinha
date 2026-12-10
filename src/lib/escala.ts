// Botão "A+": tamanho da letra em 3 níveis, guardado no aparelho.
export const ESCALAS = [1, 1.15, 1.3] as const
const CHAVE = 'fv:escala'

export function lerNivel(): number {
  try {
    const n = Number(localStorage.getItem(CHAVE))
    return Number.isInteger(n) && n >= 0 && n < ESCALAS.length ? n : 0
  } catch {
    return 0
  }
}

export function aplicarNivel(nivel: number): void {
  document.documentElement.style.setProperty('--escala-fonte', String(ESCALAS[nivel] ?? 1))
  window.dispatchEvent(new CustomEvent('fv:escala', { detail: nivel }))
  try {
    localStorage.setItem(CHAVE, String(nivel))
  } catch {
    /* sem armazenamento: só não lembra da escolha */
  }
}
