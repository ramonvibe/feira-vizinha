import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import type { Pedido } from '../../lib/tipos'
import { useToast } from '../ui'
import { primeiroNome } from './util'

/**
 * Toast "Pedido novo de Fulano" quando chega pedido com a tela aberta (o useDados recarrega
 * sozinho quando o cliente pede pelo outro celular). Compara com os pedidos já vistos, guardados num ref.
 */
export function useAvisoPedidoNovo(pedidos: Pedido[] | null, comLink = true) {
  const toast = useToast()
  const navigate = useNavigate()
  const vistos = useRef<Set<string> | null>(null)

  useEffect(() => {
    if (!pedidos) return
    const antes = vistos.current
    vistos.current = new Set(pedidos.map((p) => p.id))
    if (!antes) return // primeira carga: nada é "novo"
    const chegaram = pedidos.filter((p) => p.status === 'recebido' && !antes.has(p.id))
    if (chegaram.length === 0) return
    const texto = chegaram.length === 1 ? `Pedido novo de ${primeiroNome(chegaram[0].cliente_nome)}` : `${chegaram.length} pedidos novos chegaram`
    toast({ texto, tipo: 'info', acao: comLink ? { rotulo: 'Ver', fazer: () => navigate('/painel/pedidos') } : undefined })
  }, [pedidos, toast, navigate, comLink])
}
