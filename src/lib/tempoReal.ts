import { useEffect, useRef } from 'react'
import { supabase } from './supabase'

// Recarrega os dados quando um pedido muda (realtime) e quando a pessoa volta para a aba.
// O realtime respeita a RLS: cada um só recebe eventos dos próprios pedidos.
export function useAtualizarPedidos(recarregar: () => void, comInsert = false): void {
  const ref = useRef(recarregar)
  useEffect(() => {
    ref.current = recarregar
  })

  useEffect(() => {
    let canal = supabase
      .channel(`pedidos-${crypto.randomUUID()}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'pedidos' }, () => ref.current())
    if (comInsert) {
      canal = canal.on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'pedidos' }, () => ref.current())
    }
    canal.subscribe()

    const aoVoltar = () => {
      if (document.visibilityState === 'visible') ref.current()
    }
    document.addEventListener('visibilitychange', aoVoltar)
    return () => {
      document.removeEventListener('visibilitychange', aoVoltar)
      void supabase.removeChannel(canal)
    }
  }, [comInsert])
}
