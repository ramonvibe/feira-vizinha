import { useCallback, useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useSessao } from '../lib/sessao'
import { dataHora, numeroCurto, reais, totalCarrinho } from '../lib/formato'
import { traduzirErro } from '../lib/erros'
import { useAtualizarPedidos } from '../lib/tempoReal'
import { ROTULO_STATUS, type Pedido, type PedidoItem, type Produto, type StatusPedido } from '../lib/tipos'
import { Carregando, Erro } from '../componentes/Estados'
import { IconeMais } from '../componentes/icones'

interface PedidoPainel extends Pick<Pedido, 'id' | 'status' | 'total' | 'criado_em'> {
  perfis: { nome: string } | null
  pedido_itens: Pick<PedidoItem, 'id' | 'nome' | 'preco' | 'quantidade'>[]
}

const VENDIDOS: StatusPedido[] = ['aceito', 'pronto', 'entregue']

export default function Painel() {
  const { temLoja, carregando, user } = useSessao()
  const uid = user?.id ?? ''
  const [pedidos, setPedidos] = useState<PedidoPainel[] | null>(null)
  const [produtos, setProdutos] = useState<Produto[]>([])
  const [erro, setErro] = useState(false)
  const [ocupado, setOcupado] = useState<string | null>(null)
  const [erroPedido, setErroPedido] = useState<{ id: string; texto: string } | null>(null)

  const carregar = useCallback(async () => {
    const [ped, prod] = await Promise.all([
      supabase
        .from('pedidos')
        .select('id,status,total,criado_em,perfis!cliente_id(nome),pedido_itens(id,nome,preco,quantidade)')
        .order('criado_em', { ascending: false }),
      // produtos são públicos na RLS: o filtro por dono é obrigatório aqui
      supabase.from('produtos').select('*').eq('vendedor_id', uid).order('nome'),
    ])
    if (ped.error || prod.error) return setErro(true)
    setErro(false)
    setPedidos(((ped.data as unknown as PedidoPainel[]) ?? []).map((p) => ({ ...p, total: Number(p.total) })))
    setProdutos(((prod.data as Produto[] | null) ?? []).map((p) => ({ ...p })))
  }, [uid])

  useEffect(() => {
    void carregar()
  }, [carregar])
  useAtualizarPedidos(() => void carregar(), true)

  if (carregando) return <Carregando />
  if (!temLoja) return <Navigate to="/loja" replace />
  if (erro) return <Erro texto="Não deu para carregar o painel. Confira a internet." aoTentar={() => void carregar()} />
  if (!pedidos) return <Carregando />

  async function mudar(p: PedidoPainel, status: StatusPedido) {
    setOcupado(p.id)
    setErroPedido(null)
    const { error } = await supabase.rpc('atualizar_status', { p_pedido: p.id, p_status: status })
    setOcupado(null)
    if (error) {
      const texto = error.message.includes('Produto esgotado')
        ? 'Não tem estoque para aceitar esse pedido. Produto esgotado.'
        : traduzirErro(error)
      setErroPedido({ id: p.id, texto })
    }
    await carregar()
  }

  const hoje = new Date().toDateString()
  const dePedidosHoje = pedidos.filter((p) => new Date(p.criado_em).toDateString() === hoje)
  const vendidoHoje = totalCarrinho(
    dePedidosHoje.filter((p) => VENDIDOS.includes(p.status)).map((p) => ({ preco: p.total, quantidade: 1 })),
  )
  const novos = pedidos.filter((p) => p.status === 'recebido').length

  return (
    <section className="flex flex-col gap-5">
      <h1 className="text-3xl font-extrabold text-marinho">Meu painel</h1>

      <div className="grid grid-cols-2 gap-3">
        <div className="vidro p-4">
          <p className="text-suave">Pedidos de hoje</p>
          <p className="tabular text-4xl font-extrabold text-marinho">{dePedidosHoje.length}</p>
        </div>
        <div className="vidro p-4">
          <p className="text-suave">Vendido hoje</p>
          <p className="tabular text-3xl font-extrabold text-marinho">{reais(vendidoHoje)}</p>
        </div>
      </div>

      <Link to="/produto/novo" className="btn btn-destaque w-full">
        <IconeMais />
        Cadastrar produto
      </Link>

      <h2 className="text-2xl font-bold text-marinho">Pedidos</h2>
      <p aria-live="polite" className="font-semibold text-terracota-texto">
        {novos > 0 ? `Você tem ${novos} ${novos === 1 ? 'pedido novo' : 'pedidos novos'} para responder.` : ''}
      </p>
      {pedidos.length === 0 ? (
        <p className="vidro p-4 text-lg text-suave">Nenhum pedido ainda. Quando alguém pedir, aparece aqui.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {pedidos.map((p) => (
            <li key={p.id} className="vidro flex flex-col gap-3 p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-lg font-bold text-marinho">{p.perfis?.nome ?? 'Cliente'}</p>
                  <p className="tabular text-suave">
                    {dataHora(p.criado_em)} · pedido {numeroCurto(p.id)}
                  </p>
                </div>
                <span data-testid="status-pedido" className={`status status-${p.status}`}>
                  {ROTULO_STATUS[p.status]}
                </span>
              </div>
              <ul>
                {p.pedido_itens.map((i) => (
                  <li key={i.id}>
                    {i.quantidade} × {i.nome}
                  </li>
                ))}
              </ul>
              <p className="tabular text-xl font-extrabold text-marinho">{reais(p.total)}</p>

              {erroPedido?.id === p.id && (
                <p role="alert" className="rounded-2xl bg-ruim-suave p-3 font-semibold text-ruim">
                  {erroPedido.texto}
                </p>
              )}

              {p.status === 'recebido' && (
                <div className="flex flex-col gap-2">
                  <button type="button" data-testid="btn-aceitar" className="btn btn-principal w-full" disabled={ocupado === p.id} onClick={() => mudar(p, 'aceito')}>
                    Aceitar
                  </button>
                  <button type="button" data-testid="btn-recusar" className="btn btn-vidro w-full" disabled={ocupado === p.id} onClick={() => mudar(p, 'recusado')}>
                    Recusar
                  </button>
                </div>
              )}
              {p.status === 'aceito' && (
                <button type="button" data-testid="btn-proximo" className="btn btn-principal w-full" disabled={ocupado === p.id} onClick={() => mudar(p, 'pronto')}>
                  Marcar como pronto
                </button>
              )}
              {p.status === 'pronto' && (
                <button type="button" data-testid="btn-proximo" className="btn btn-principal w-full" disabled={ocupado === p.id} onClick={() => mudar(p, 'entregue')}>
                  Marcar como entregue
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      <h2 className="text-2xl font-bold text-marinho">Meu estoque</h2>
      {produtos.length === 0 ? (
        <p className="vidro p-4 text-lg text-suave">Você ainda não cadastrou produtos.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {produtos.map((pr) => (
            <li key={pr.id} className="vidro flex items-center justify-between gap-3 p-4">
              <div>
                <p className="font-bold text-marinho">{pr.nome}</p>
                {pr.quantidade > 0 ? (
                  <p data-testid={`estoque-${pr.id}`} className="tabular text-suave">
                    {pr.quantidade} disponíveis
                  </p>
                ) : (
                  <p data-testid={`estoque-${pr.id}`}>
                    <span className="status status-recusado">Esgotado</span>
                  </p>
                )}
              </div>
              <Link to={`/produto/${pr.id}`} aria-label={`Editar ${pr.nome}`} className="btn btn-vidro">
                Editar
              </Link>
            </li>
          ))}
        </ul>
      )}

      <Link to="/loja" className="btn btn-vidro w-full">
        Editar minha loja
      </Link>
    </section>
  )
}
