// Sacola do cliente (um vendedor por vez, como numa barraca de feira). Fica no aparelho, por janela.
import { useSyncExternalStore } from 'react'
import { JANELA } from '../dados/sessao'

export interface ItemSacola {
  produto_id: string
  nome: string
  preco: number // só para mostrar; o preço que vale é o do banco, no criarPedido
  quantidade: number
  maximo: number // estoque visto na hora de adicionar
  foto_url: string | null
}

export interface Sacola {
  vendedor_id: string
  vendedor_nome: string
  itens: ItemSacola[]
}

const CHAVE = `fv:sacola:${JANELA}`
const ouvintes = new Set<() => void>()

function lerInicial(): Sacola | null {
  try {
    const v = localStorage.getItem(CHAVE)
    return v ? (JSON.parse(v) as Sacola) : null
  } catch {
    return null
  }
}
let atual: Sacola | null = lerInicial()

function salvar(nova: Sacola | null) {
  atual = nova && nova.itens.length > 0 ? nova : null
  try {
    if (atual) localStorage.setItem(CHAVE, JSON.stringify(atual))
    else localStorage.removeItem(CHAVE)
  } catch {
    /* só não lembra */
  }
  for (const o of [...ouvintes]) o()
}

export function lerSacola(): Sacola | null {
  return atual
}

/** Muda a quantidade de um produto (0 tira). Trocar de vendedor esvazia a sacola anterior. */
export function definirQuantidade(vendedor: { id: string; nome: string }, item: Omit<ItemSacola, 'quantidade'>, quantidade: number) {
  const base: Sacola = atual && atual.vendedor_id === vendedor.id ? structuredClone(atual) : { vendedor_id: vendedor.id, vendedor_nome: vendedor.nome, itens: [] }
  const q = Math.max(0, Math.min(item.maximo, Math.floor(quantidade)))
  const i = base.itens.findIndex((x) => x.produto_id === item.produto_id)
  if (q === 0) {
    if (i >= 0) base.itens.splice(i, 1)
  } else if (i >= 0) base.itens[i] = { ...item, quantidade: q }
  else base.itens.push({ ...item, quantidade: q })
  salvar(base)
}

export function esvaziarSacola() {
  salvar(null)
}

export function totalSacola(s: Sacola | null): { itens: number; total: number } {
  if (!s) return { itens: 0, total: 0 }
  return {
    itens: s.itens.reduce((n, i) => n + i.quantidade, 0),
    total: s.itens.reduce((c, i) => c + Math.round(i.preco * 100) * i.quantidade, 0) / 100,
  }
}

export function useSacola(): Sacola | null {
  return useSyncExternalStore(
    (fn) => {
      ouvintes.add(fn)
      return () => ouvintes.delete(fn)
    },
    () => atual,
  )
}
