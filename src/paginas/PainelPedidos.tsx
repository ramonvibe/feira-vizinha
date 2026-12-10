import { useState } from 'react'
import { Navigate, useSearchParams } from 'react-router-dom'
import { pedidosRecebidos } from '../dados/api'
import { useDados } from '../lib/dados'
import { useSessao } from '../lib/sessao'
import type { Pedido, StatusPedido } from '../lib/tipos'
import { CabecalhoTela, ErroCarga, Esqueleto, Vazio } from '../componentes/ui'
import CartaoPedido from '../componentes/vendedor/CartaoPedido'
import { useAvisoPedidoNovo } from '../componentes/vendedor/avisos'

type Filtro = 'novos' | 'preparando' | 'prontos' | 'concluidos'

const FILTROS: { id: Filtro; rotulo: string; status: StatusPedido[] }[] = [
  { id: 'novos', rotulo: 'Novos', status: ['recebido'] },
  { id: 'preparando', rotulo: 'Preparando', status: ['aceito'] },
  { id: 'prontos', rotulo: 'Prontos', status: ['pronto'] },
  { id: 'concluidos', rotulo: 'Concluídos', status: ['entregue', 'recusado'] },
]

const VAZIO: Record<Filtro, { titulo: string; texto: string }> = {
  novos: { titulo: 'Nenhum pedido esperando', texto: 'Quando um vizinho pedir, o pedido aparece aqui na hora, com um aviso no sino.' },
  preparando: { titulo: 'Nada para preparar agora', texto: 'Os pedidos que você aceitar ficam aqui até você marcar como pronto.' },
  prontos: { titulo: 'Nenhum pedido parado', texto: 'Quando marcar um pedido como pronto, ele espera aqui até o cliente buscar ou receber.' },
  concluidos: { titulo: 'Ainda não há pedidos concluídos', texto: 'Os pedidos entregues e os recusados ficam guardados aqui.' },
}

const POR_PAGINA = 15

// Lista de pedidos por etapa. O cartão em que a vendedora mexe continua à vista com o status novo.
export default function PainelPedidos() {
  const { temLoja } = useSessao()
  const [params, setParams] = useSearchParams()
  const pedido = params.get('filtro')
  const filtro: Filtro = FILTROS.some((f) => f.id === pedido) ? (pedido as Filtro) : 'novos'
  const carga = useDados(() => pedidosRecebidos(), [])
  useAvisoPedidoNovo(carga.dados, false)
  const [mexidos, setMexidos] = useState<Set<string>>(() => new Set())
  const [limite, setLimite] = useState(POR_PAGINA)

  if (!temLoja) return <Navigate to="/loja" replace />

  function escolher(f: Filtro) {
    setMexidos(new Set())
    setLimite(POR_PAGINA)
    setParams(f === 'novos' ? {} : { filtro: f }, { replace: true })
  }

  const todos = carga.dados ?? []
  const contar = (f: (typeof FILTROS)[number]) => todos.filter((p) => f.status.includes(p.status)).length
  const atual = FILTROS.find((f) => f.id === filtro)!
  const lista: Pedido[] = todos
    .filter((p) => atual.status.includes(p.status) || mexidos.has(p.id))
    // em aberto: o mais antigo primeiro (fila da cozinha); concluídos: o mais recente primeiro
    .sort((a, b) => (filtro === 'concluidos' ? b.criado_em.localeCompare(a.criado_em) : a.criado_em.localeCompare(b.criado_em)))
  const visiveis = lista.slice(0, limite)

  return (
    <section className="flex flex-col gap-5 entra">
      <CabecalhoTela titulo="Pedidos" />

      <div className="faixa -mx-4 px-4" role="group" aria-label="Mostrar pedidos">
        {FILTROS.map((f) => {
          const n = contar(f)
          return (
            <button key={f.id} type="button" className="chip" aria-pressed={filtro === f.id} onClick={() => escolher(f.id)}>
              {f.rotulo}
              {f.id !== 'concluidos' && n > 0 && (
                <span className={`tabular grid h-6 min-w-6 place-items-center rounded-full px-1.5 text-xs font-black ${filtro === f.id ? 'bg-papel/20' : f.id === 'novos' ? 'bg-marca text-white' : 'bg-papel-2'}`}>
                  {n}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {carga.carregando ? (
        <Esqueleto linhas={3} altura="h-48" />
      ) : carga.erro ? (
        <ErroCarga texto={carga.erro} aoTentar={carga.recarregar} />
      ) : lista.length === 0 ? (
        <Vazio {...VAZIO[filtro]} />
      ) : (
        <>
          {filtro === 'novos' && (
            <p className="text-[.9375rem] text-suave">
              Ao aceitar, o estoque baixa na hora. Se faltar algum item, nada é baixado e você decide o que fazer.
            </p>
          )}
          <div className="flex flex-col gap-3 entra-lista">
            {visiveis.map((p) => (
              <CartaoPedido key={p.id} pedido={p} aoMexer={(id) => setMexidos((s) => new Set(s).add(id))} />
            ))}
          </div>
          {lista.length > limite && (
            <button type="button" className="btn btn-linha w-full" onClick={() => setLimite((l) => l + POR_PAGINA)}>
              Mostrar mais {Math.min(POR_PAGINA, lista.length - limite)}
            </button>
          )}
        </>
      )}
    </section>
  )
}
