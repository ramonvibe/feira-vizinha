import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import type { User } from '@supabase/supabase-js'
import { supabase } from './supabase'
import type { Perfil } from './tipos'

interface Sessao {
  carregando: boolean
  user: User | null
  perfil: Perfil | null
  temLoja: boolean
  recarregar: () => Promise<void>
}

const Contexto = createContext<Sessao | null>(null)

export function rotaInicial(perfil: Perfil | null, temLoja: boolean): string {
  if (perfil?.papel === 'vendedor') return temLoja ? '/painel' : '/loja'
  return '/'
}

export function ProvedorSessao({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [iniciou, setIniciou] = useState(false)
  const [perfil, setPerfil] = useState<Perfil | null>(null)
  const [temLoja, setTemLoja] = useState(false)
  const [perfilDe, setPerfilDe] = useState<string | null>(null)

  useEffect(() => {
    // Só guarda o usuário aqui: chamar o banco dentro deste callback pode travar o cliente.
    const { data } = supabase.auth.onAuthStateChange((_evento, sessao) => {
      setUser(sessao?.user ?? null)
      setIniciou(true)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const carregar = useCallback(async (uid: string | undefined) => {
    if (!uid) {
      setPerfil(null)
      setTemLoja(false)
      setPerfilDe(null)
      return
    }
    const [p, v] = await Promise.all([
      supabase.from('perfis').select('id,papel,nome,criado_em').eq('id', uid).maybeSingle(),
      supabase.from('vendedores').select('id').eq('id', uid).maybeSingle(),
    ])
    setPerfil((p.data as Perfil | null) ?? null)
    setTemLoja(Boolean(v.data))
    setPerfilDe(uid)
  }, [])

  const uid = user?.id
  useEffect(() => {
    void carregar(uid)
  }, [uid, carregar])

  const carregando = !iniciou || (user !== null && perfilDe !== user.id)
  const valor: Sessao = {
    carregando,
    user,
    perfil: user ? perfil : null,
    temLoja,
    recarregar: () => carregar(uid),
  }
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>
}

export function useSessao(): Sessao {
  const c = useContext(Contexto)
  if (!c) throw new Error('useSessao fora do ProvedorSessao')
  return c
}
