// Pequenas regras de texto das telas de conta e pedido.

/** "Seu Antônio" é ele; "Dona Marta", "Júlia", "Bia" são ela. */
export function ehMasculino(dono: string): boolean {
  return /^(seu|sr\.?|tio)\s/i.test(dono.trim())
}

/** Pronome e artigo certos para quem vende ("ao Seu Antônio", "à Dona Marta"). */
export function generoDe(dono: string) {
  const m = ehMasculino(dono)
  return { ela: m ? 'Ele' : 'Ela', ela_: m ? 'ele' : 'ela', a: m ? 'o' : 'a', ao: m ? 'ao' : 'à', vendedora: m ? 'vendedor' : 'vendedora' }
}

/** "2 × Bolo de pote, 1 × Suco" com no máximo `max` itens e "+1" no fim. */
export function resumoItens(itens: { nome: string; quantidade: number }[], max = 2): string {
  const parte = itens.slice(0, max).map((i) => `${i.quantidade} × ${i.nome}`).join(', ')
  return itens.length > max ? `${parte} e mais ${itens.length - max}` : parte
}
