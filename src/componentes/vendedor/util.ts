// Pequenas ajudas das telas da vendedora (sem React).
import type { Pedido } from '../../lib/tipos'

/** "R$ 1.240" (sem centavos), para números de destaque e rótulos do gráfico. */
export function reaisInteiro(n: number): string {
  return 'R$ ' + Math.round(n).toLocaleString('pt-BR')
}

export function primeiroNome(nome: string): string {
  const partes = nome.trim().split(/\s+/)
  // "Seu Raimundo", "Dona Lúcia": o pronome sozinho não identifica ninguém
  return /^(seu|dona|sr\.?|sra\.?)$/i.test(partes[0]) && partes[1] ? `${partes[0]} ${partes[1]}` : partes[0]
}

export function ehHoje(iso: string, agora = new Date()): boolean {
  return new Date(iso).toDateString() === agora.toDateString()
}

/** "quinta-feira, 10 de dezembro" → "Quinta-feira, 10 de dezembro". */
export function dataDeHoje(agora = new Date()): string {
  const t = agora.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })
  return t.charAt(0).toUpperCase() + t.slice(1)
}

/** Pedidos que viraram venda (o estoque já foi baixado). */
export const VENDIDO = new Set<Pedido['status']>(['aceito', 'pronto', 'entregue'])

/** "81900000001" → "(81) 90000-0001". Sem DDD ou com tamanho estranho, devolve como veio. */
export function telefoneBonito(digitos: string): string {
  const d = digitos.replace(/\D/g, '')
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
  return digitos
}
