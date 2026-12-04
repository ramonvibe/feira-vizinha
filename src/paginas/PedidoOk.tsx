import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { linkWhats, numeroCurto, reais } from '../lib/formato'
import type { PedidoItem } from '../lib/tipos'
import { Carregando, Erro } from '../componentes/Estados'
import { IconeCheck, IconeConversa } from '../componentes/icones'

interface PedidoCompleto {
  id: string
  total: number
  vendedores: { nome_loja: string; whatsapp: string } | null
  pedido_itens: Pick<PedidoItem, 'id' | 'nome' | 'preco' | 'quantidade'>[]
}

export default function PedidoOk() {
  const { id = '' } = useParams()
  const [pedido, setPedido] = useState<PedidoCompleto | null>(null)
  const [estado, setEstado] = useState<'carregando' | 'ok' | 'erro'>('carregando')
  const [tentativa, setTentativa] = useState(0)

  useEffect(() => {
    let ativo = true
    setEstado('carregando')
    void supabase
      .from('pedidos')
      .select('id,total,vendedores(nome_loja,whatsapp),pedido_itens(id,nome,preco,quantidade)')
      .eq('id', id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!ativo) return
        if (error || !data) return setEstado('erro')
        setPedido(data as unknown as PedidoCompleto)
        setEstado('ok')
      })
    return () => {
      ativo = false
    }
  }, [id, tentativa])

  if (estado === 'carregando') return <Carregando />
  if (estado === 'erro' || !pedido)
    return <Erro texto="Não achamos esse pedido. Veja em Meus pedidos." aoTentar={() => setTentativa((n) => n + 1)} />

  const curto = numeroCurto(pedido.id)
  const mensagem = `Olá! Fiz o pedido ${curto} na Feira Vizinha. Podemos combinar o pagamento e a retirada?`

  return (
    <section className="flex flex-col gap-5">
      <div className="flex items-center gap-3 text-bom">
        <IconeCheck />
        <h1 className="text-3xl font-extrabold">Pedido enviado!</h1>
      </div>

      <div className="vidro flex flex-col gap-2 p-5">
        <p className="text-suave">
          Pedido <span className="tabular font-bold text-marinho">{curto}</span>
          {pedido.vendedores && <> · {pedido.vendedores.nome_loja}</>}
        </p>
        <ul className="flex flex-col gap-1">
          {pedido.pedido_itens.map((i) => (
            <li key={i.id} className="flex justify-between gap-3">
              <span>
                {i.quantidade} × {i.nome}
              </span>
              <span className="tabular font-semibold">{reais(Number(i.preco) * i.quantidade)}</span>
            </li>
          ))}
        </ul>
        <p className="tabular flex justify-between text-xl font-extrabold text-marinho">
          <span>Total</span>
          <span>{reais(Number(pedido.total))}</span>
        </p>
      </div>

      <p className="rounded-2xl bg-aviso-suave p-4 text-lg font-bold text-aviso">
        Pagamento e retirada: combine com o vendedor (Pix ou dinheiro)
      </p>

      {pedido.vendedores && (
        <a className="btn btn-whats w-full" href={linkWhats(pedido.vendedores.whatsapp, mensagem)} target="_blank" rel="noopener noreferrer">
          <IconeConversa />
          Combinar no WhatsApp
        </a>
      )}
      <Link to="/meus-pedidos" className="btn btn-principal w-full">
        Ver meus pedidos
      </Link>
    </section>
  )
}
