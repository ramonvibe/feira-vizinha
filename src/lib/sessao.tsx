import { createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from 'react'
import { entrarComo, perfilAtual } from '../dados/api'
import { assinar } from '../dados/banco'
import { assinarSessao, COMO_NA_URL } from '../dados/sessao'
import type { Perfil } from './tipos'

interface Sessao {
  carregando: boolean
  perfil: Perfil | null
  temLoja: boolean
}

const Contexto = createContext<Sessao | null>(null)

export function rotaInicial(perfil: Perfil | null, temLoja: boolean): string {
  if (perfil?.papel === 'vendedor') return temLoja ? '/painel' : '/loja'
  return '/'
}

// Instantâneo estável para o useSyncExternalStore (só muda quando o texto muda).
let ultimo = ''
let ultimoValor: { perfil: Perfil | null; temLoja: boolean } = { perfil: null, temLoja: false }
function instantaneo() {
  const v = perfilAtual()
  const chave = JSON.stringify(v)
  if (chave !== ultimo) {
    ultimo = chave
    ultimoValor = v
  }
  return ultimoValor
}
function assinarTudo(fn: () => void) {
  const a = assinar(fn)
  const b = assinarSessao(fn)
  return () => {
    a()
    b()
  }
}

export function ProvedorSessao({ children }: { children: ReactNode }) {
  const [pronto, setPronto] = useState(!COMO_NA_URL)
  useEffect(() => {
    // Login automático da apresentação (?como=ana): só se ninguém estiver logado nesta janela.
    if (COMO_NA_URL && !perfilAtual().perfil) entrarComo(COMO_NA_URL)
    setPronto(true)
  }, [])
  const { perfil, temLoja } = useSyncExternalStore(assinarTudo, instantaneo)
  return <Contexto.Provider value={{ carregando: !pronto, perfil, temLoja }}>{children}</Contexto.Provider>
}

export function useSessao(): Sessao {
  const c = useContext(Contexto)
  if (!c) throw new Error('useSessao fora do ProvedorSessao')
  return c
}
