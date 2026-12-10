// Funções puras de formatação (sem acesso a rede ou DOM), fáceis de testar.

const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

export function reais(n: number): string {
  return moeda.format(n)
}

export function linkWhats(numero: string, texto: string): string {
  return `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`
}

export interface ItemCarrinho {
  preco: number
  quantidade: number
}

// Soma em centavos inteiros para não acumular erro de ponto flutuante (0,1 + 0,2).
export function totalCarrinho(itens: readonly ItemCarrinho[]): number {
  const centavos = itens.reduce((soma, i) => soma + Math.round(i.preco * 100) * i.quantidade, 0)
  return centavos / 100
}

export function numeroCurto(id: string): string {
  return id.slice(0, 8)
}

export function iniciais(nome: string): string {
  // só palavras que começam com letra: "Brigadeiro (cento)" vira "BC", não "B("
  const partes = nome.split(/[^\p{L}\p{N}]+/u).filter((w) => /^\p{L}/u.test(w))
  if (partes.length === 0) return '?'
  const primeira = partes[0][0]
  const ultima = partes.length > 1 ? partes[partes.length - 1][0] : ''
  return (primeira + ultima).toUpperCase()
}

// Só números, com DDD, e prefixo 55. Devolve null se não der 10 a 13 dígitos (regra do banco).
export function normalizarWhats(entrada: string): string | null {
  const digitos = entrada.replace(/\D/g, '')
  if (digitos.length < 10) return null
  const completo = digitos.length <= 11 ? `55${digitos}` : digitos
  return /^[0-9]{10,13}$/.test(completo) ? completo : null
}

// Para mostrar no campo: tira o 55 do começo.
export function semPais(numero: string): string {
  return numero.length > 11 && numero.startsWith('55') ? numero.slice(2) : numero
}

// Aceita "8", "8,5", "8,00", "R$ 8,00", "1.200,50". Devolve null se não for um valor válido.
export function parsePreco(texto: string): number | null {
  let t = texto.replace(/R\$|\s/g, '')
  if (t === '') return null
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.')
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return null
  return Math.round(Number(t) * 100) / 100
}

export function precoParaCampo(preco: number): string {
  return preco.toFixed(2).replace('.', ',')
}

export function dataHora(iso: string): string {
  return new Date(iso).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function hora(iso: string): string {
  return new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
}

/** "agora", "há 5 min", "há 2 h", "ontem", "12/11". */
export function tempoRelativo(iso: string, agora = Date.now()): string {
  const min = Math.round((agora - Date.parse(iso)) / 60000)
  if (min < 1) return 'agora'
  if (min < 60) return `há ${min} min`
  const h = Math.round(min / 60)
  const d = new Date(iso)
  const hoje = new Date(agora)
  if (d.toDateString() === hoje.toDateString()) return `há ${h} h`
  const ontem = new Date(agora - 864e5)
  if (d.toDateString() === ontem.toDateString()) return 'ontem'
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
}

export function saudacao(agora = new Date()): string {
  const h = agora.getHours()
  return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'
}

export function plural(n: number, um: string, varios: string): string {
  return `${n} ${n === 1 ? um : varios}`
}
