// Banco simulado do modo demonstração: o estado inteiro fica no localStorage do navegador.
// Toda escrita relê o estado salvo, aplica a mudança e grava numa única passada síncrona
// (o JavaScript não intercala duas escritas), o equivalente da transação do Postgres.
// O evento "storage" avisa as outras abas e iframes: o pedido feito no celular do cliente
// aparece na hora no celular da vendedora, como o realtime do Supabase.
import { gerarSemente, VERSAO_SEMENTE, type Estado } from './semente'

const CHAVE = 'fv:banco'
type Ouvinte = () => void
const ouvintes = new Set<Ouvinte>()

let cache: Estado | null = null
let cacheBruto: string | null = null

function armazenamento(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

function carregar(): Estado {
  const ls = armazenamento()
  const bruto = ls?.getItem(CHAVE) ?? null
  if (cache && (bruto === cacheBruto || !ls)) return cache
  if (bruto) {
    try {
      const e = JSON.parse(bruto) as Estado
      if (e.versao === VERSAO_SEMENTE) {
        cache = e
        cacheBruto = bruto
        return e
      }
    } catch {
      /* estado corrompido: recomeça da semente */
    }
  }
  const novo = gerarSemente()
  gravar(novo)
  return novo
}

function gravar(e: Estado) {
  const bruto = JSON.stringify(e)
  cache = e
  cacheBruto = bruto
  try {
    armazenamento()?.setItem(CHAVE, bruto)
  } catch {
    /* cota cheia (muitas fotos): mantém só em memória */
    try {
      armazenamento()?.removeItem(CHAVE)
    } catch {
      /* nada */
    }
    cacheBruto = null
  }
}

function avisar() {
  for (const o of [...ouvintes]) o()
}

/** Leitura: devolve o estado atual (não altere o objeto devolvido). */
export function ler(): Estado {
  return carregar()
}

/** Escrita atômica: se `fn` lançar erro, nada é gravado. */
export function alterar<T>(fn: (e: Estado) => T): T {
  const copia = structuredClone(carregar())
  const resultado = fn(copia)
  gravar(copia)
  avisar()
  return resultado
}

/** Avisa quando qualquer dado mudar (nesta aba ou em outra). Devolve a função para cancelar. */
export function assinar(fn: Ouvinte): () => void {
  ouvintes.add(fn)
  return () => ouvintes.delete(fn)
}

/** Apaga tudo e volta aos dados de exemplo. */
export function recomecar(): void {
  gravar(gerarSemente())
  avisar()
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (ev) => {
    if (ev.key === CHAVE || ev.key === null) {
      cache = null
      avisar()
    }
  })
}

export function novoId(prefixo: string): string {
  const aleatorio = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID().slice(0, 8) : Math.random().toString(36).slice(2, 10)
  return `${prefixo}-${aleatorio}`
}
