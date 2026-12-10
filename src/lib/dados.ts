import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { assinar } from '../dados/banco'
import { mensagemDe } from '../dados/api'

export interface Carga<T> {
  dados: T | null
  erro: string | null
  carregando: boolean // só na primeira carga (as recargas por mudança não piscam a tela)
  recarregar: () => void
}

/**
 * Busca assíncrona que recarrega sozinha quando qualquer dado muda (nesta aba ou em outro celular),
 * como o realtime do Supabase. Respostas antigas são descartadas.
 */
export function useDados<T>(buscar: () => Promise<T>, deps: unknown[]): Carga<T> {
  const [dados, setDados] = useState<T | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [carregando, setCarregando] = useState(true)
  const versao = useRef(0)
  const ref = useRef(buscar)
  ref.current = buscar

  const executar = useCallback((primeira: boolean) => {
    const minha = ++versao.current
    if (primeira) setCarregando(true)
    ref.current().then(
      (d) => {
        if (minha !== versao.current) return
        setDados(d)
        setErro(null)
        setCarregando(false)
      },
      (e: unknown) => {
        if (minha !== versao.current) return
        setErro(mensagemDe(e))
        setCarregando(false)
      },
    )
  }, [])

  useEffect(() => {
    executar(true)
    return assinar(() => executar(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  return { dados, erro, carregando, recarregar: () => executar(true) }
}

/** Valor síncrono derivado do banco (contador de notificações, favorito…), sempre atualizado. */
export function useAoVivo<T>(ler: () => T): T {
  const ref = useRef(ler)
  ref.current = ler
  const cache = useRef<{ chave: string; valor: T } | null>(null)
  const instantaneo = useCallback(() => {
    const valor = ref.current()
    const chave = JSON.stringify(valor)
    if (!cache.current || cache.current.chave !== chave) cache.current = { chave, valor }
    return cache.current.valor
  }, [])
  return useSyncExternalStore(assinar, instantaneo)
}
