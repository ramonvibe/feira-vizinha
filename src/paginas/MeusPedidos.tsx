import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { dataHora, numeroCurto, reais } from '../lib/formato'
import { useAtualizarPedidos } from '../lib/tempoReal'
import { ROTULO_STATUS, type Pedido, type PedidoHistorico, type StatusPedido } from '../lib/tipos'
import { Carregando, Erro } from '../componentes/Estados'

interface PedidoLista extends Pick<Pedido, 'id' | 'status' | 'total' | 'criado_em'> {
  vendedores: { nome_loja: string } | null
  pedido_historico: Pick<PedidoHistorico, 'status' | 'em'>[]
}

function LinhaDoTempo({ historico, status }: { historico: PedidoLista['pedido_historico']; status: StatusPedido }) {
  const feitos = new Map(historico.map((h) => [h.status, h.em]))
  const etapas: StatusPedido[] = status === 'recusado' ? ['recebido', 'recusado'] : ['recebido', 'aceito', 'pronto', 'entregue']
  return (
    <ol className="mt-3 flex flex-col">
      {etapas.map((etapa, idx) => {
        const em = feitos.get(etapa)
        const feito = em !== undefined
        const recusa = etapa === 'recusado'
        const ultimo = idx === etapas.length - 1
        return (
          <li key={etapa} className="flex gap-3" aria-current={etapa === status ? 'step' : undefined}>
            <div className="flex flex-col items-center">
              <span className={`h-4 w-4 rounded-full ${feito ? (recusa ? 'bg-ruim' : 'bg-marinho') : 'bg-creme-2 ring-2 ring-suave/40'}`} />
              {!ultimo && <span className={`h-6 w-0.5 ${feito ? 'bg-marinho' : 'bg-suave/30'}`} />}
            </div>
            <p className={`-mt-1 ${feito ? (recusa ? 'font-bold text-ruim' : 'font-bold text-marinho') : 'text-suave'}`}>
              {ROTULO_STATUS[etapa]}
              <span className="sr-only">{feito ? ' (feito)' : ' (ainda não)'}</span>
              {em && <span className="tabular ml-2 font-normal text-suave">{dataHora(em)}</span>}
            </p>
          </li>
        )
      })}
    </ol>
  )
}

export default function MeusPedidos() {
  const [pedidos, setPedidos] = useState<PedidoLista[] | null>(null)
  const [erro, setErro] = useState(false)

  const carregar = useCallback(async () => {
    const { data, error } = await supabase
      .from('pedidos')
      .select('id,status,total,criado_em,vendedores(nome_loja),pedido_historico(status,em)')
      .order('criado_em', { ascending: false })
    if (error) return setErro(true)
    setErro(false)
    setPedidos(
      ((data as unknown as PedidoLista[]) ?? []).map((p) => ({
        ...p,
        total: Number(p.total),
        pedido_historico: [...p.pedido_historico].sort((a, b) => a.em.localeCompare(b.em)),
      })),
    )
  }, [])

  useEffect(() => {
    void carregar()
  }, [carregar])
  useAtualizarPedidos(() => void carregar())

  if (erro) return <Erro texto="Não deu para carregar seus pedidos. Confira a internet." aoTentar={() => void carregar()} />
  if (!pedidos) return <Carregando />

  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-3xl font-extrabold text-marinho">Meus pedidos</h1>
      {pedidos.length === 0 ? (
        <div className="vidro flex flex-col gap-3 p-5">
          <p className="text-lg">Você ainda não fez pedidos.</p>
          <Link to="/" className="btn btn-principal">Ver quem vende perto</Link>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {pedidos.map((p) => (
            <li key={p.id} className="vidro p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-lg font-bold text-marinho">{p.vendedores?.nome_loja ?? 'Loja'}</p>
                  <p className="tabular text-suave">
                    {dataHora(p.criado_em)} · pedido {numeroCurto(p.id)}
                  </p>
                  <p className="tabular text-lg font-semibold">{reais(p.total)}</p>
                </div>
                <span data-testid="status-pedido" className={`status status-${p.status}`}>
                  {ROTULO_STATUS[p.status]}
                </span>
              </div>
              <LinhaDoTempo historico={p.pedido_historico} status={p.status} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
