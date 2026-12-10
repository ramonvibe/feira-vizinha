// Unidades de venda oferecidas no cadastro de produto.

export const UNIDADES = ['un', 'pote', 'marmita', 'kg', 'dúzia', 'molho', 'serviço'] as const
export const OUTRA = 'outra'

/** Como se escreve no chip: "un" é jargão de etiqueta, para a Dona Marta é "unidade". */
export const ROTULO_UNIDADE: Record<string, string> = { un: 'unidade' }

/** A unidade que a gente recomenda para cada categoria de loja (default que dá para trocar). */
export function unidadePadrao(categoria: string | undefined): string {
  switch (categoria) {
    case 'Comida': return 'marmita'
    case 'Doces': return 'pote'
    case 'Horta': return 'kg'
    case 'Serviços': return 'serviço'
    default: return 'un'
  }
}
