// Onde o cliente está (bairro ou GPS simulado) e o raio escolhido, lembrados no aparelho.
import { useSyncExternalStore } from 'react'
import type { Local } from '../dados/api'
import { JANELA } from '../dados/sessao'

const CHAVE_LOCAL = `fv:local:${JANELA}`
const CHAVE_RAIO = `fv:raio:${JANELA}`
const ouvintes = new Set<() => void>()

function lerJson<T>(chave: string, padrao: T): T {
  try {
    const v = localStorage.getItem(chave)
    return v ? (JSON.parse(v) as T) : padrao
  } catch {
    return padrao
  }
}

let local: Local | null = lerJson<Local | null>(CHAVE_LOCAL, null)
let raio: number = lerJson<number>(CHAVE_RAIO, 2)
let instantaneo = { local, raio }

function mudou() {
  instantaneo = { local, raio }
  for (const o of [...ouvintes]) o()
}

export function definirLocal(novo: Local | null) {
  local = novo
  try {
    if (novo) localStorage.setItem(CHAVE_LOCAL, JSON.stringify(novo))
    else localStorage.removeItem(CHAVE_LOCAL)
  } catch {
    /* só não lembra */
  }
  mudou()
}

export function definirRaio(km: number) {
  raio = km
  try {
    localStorage.setItem(CHAVE_RAIO, JSON.stringify(km))
  } catch {
    /* só não lembra */
  }
  mudou()
}

export function useLocal(): { local: Local | null; raio: number } {
  return useSyncExternalStore(
    (fn) => {
      ouvintes.add(fn)
      return () => ouvintes.delete(fn)
    },
    () => instantaneo,
  )
}
