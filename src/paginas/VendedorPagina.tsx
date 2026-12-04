import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useSessao } from '../lib/sessao'
import { linkWhats, reais, totalCarrinho, iniciais } from '../lib/formato'
import type { Produto, Vendedor } from '../lib/tipos'
import Avatar from '../componentes/Avatar'
import { Aviso, Carregando, Erro } from '../componentes/Estados'
import { IconeConversa, IconeMais, IconeMenos } from '../componentes/icones'

type Carrinho = Record<string, number>

function traduzirPedido(msg: string): string {
  const esgotado = /Produto esgotado: (.+)/.exec(msg)
  if (esgotado) return `${esgotado[1]} acabou. Diminua a quantidade ou tire o item e confirme de novo.`
  if (msg.includes('cliente')) return 'Só clientes podem fazer pedidos. Entre com uma conta de cliente.'
  return 'Não deu para enviar o pedido. Confira a internet e tente de novo.'
}

export default function VendedorPagina() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const { perfil } = useSessao()
  const chaveCarrinho = `fv:carrinho:${id}`

  const [vendedor, setVendedor] = useState<Vendedor | null>(null)
  const [produtos, setProdutos] = useState<Produto[]>([])
  const [estado, setEstado] = useState<'carregando' | 'ok' | 'erro' | 'naoAchou'>('carregando')
  const [tentativa, setTentativa] = useState(0)
  const [carrinho, setCarrinho] = useState<Carrinho>(() => {
    try {
      return JSON.parse(sessionStorage.getItem(chaveCarrinho) ?? '{}') as Carrinho
    } catch {
      return {}
    }
  })
  const [revisando, setRevisando] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [erroPedido, setErroPedido] = useState('')
  const revisaoRef = useRef<HTMLElement>(null)

  useEffect(() => {
    let ativo = true
    setEstado('carregando')
    void Promise.all([
      supabase.from('vendedores').select('*').eq('id', id).maybeSingle(),
      supabase.from('produtos').select('*').eq('vendedor_id', id).order('nome'),
    ]).then(([v, p]) => {
      if (!ativo) return
      if (v.error || p.error) return setEstado('erro')
      if (!v.data) return setEstado('naoAchou')
      setVendedor(v.data as Vendedor)
      setProdutos(((p.data as Produto[] | null) ?? []).map((x) => ({ ...x, preco: Number(x.preco) })))
      setEstado('ok')
    })
    return () => {
      ativo = false
    }
  }, [id, tentativa])

  useEffect(() => {
    sessionStorage.setItem(chaveCarrinho, JSON.stringify(carrinho))
  }, [carrinho, chaveCarrinho])

  if (estado === 'carregando') return <Carregando />
  if (estado === 'erro') return <Erro texto="Não deu para abrir a loja. Confira a internet." aoTentar={() => setTentativa((n) => n + 1)} />
  if (estado === 'naoAchou' || !vendedor)
    return (
      <div className="vidro flex flex-col gap-3 p-5">
        <p className="text-lg">Não achamos essa loja.</p>
        <Link to="/" className="btn btn-principal">Voltar para a busca</Link>
      </div>
    )

  const podeComprar = !perfil || perfil.papel === 'cliente'
  // Nunca passa do estoque, mesmo que o estoque tenha mudado desde que o carrinho foi guardado.
  const itens = produtos
    .map((p) => ({ produto: p, quantidade: Math.min(carrinho[p.id] ?? 0, p.quantidade) }))
    .filter((i) => i.quantidade > 0)
  const qtdTotal = itens.reduce((s, i) => s + i.quantidade, 0)
  const total = totalCarrinho(itens.map((i) => ({ preco: i.produto.preco, quantidade: i.quantidade })))

  function mudar(p: Produto, delta: number) {
    setCarrinho((c) => {
      const nova = Math.max(0, Math.min(p.quantidade, (c[p.id] ?? 0) + delta))
      return { ...c, [p.id]: nova }
    })
  }

  function verPedido() {
    if (!perfil) {
      navigate('/entrar', { state: { from: `/vendedor/${id}` } })
      return
    }
    setRevisando(true)
    setTimeout(() => revisaoRef.current?.scrollIntoView({ block: 'start' }), 0)
  }

  async function confirmar() {
    if (!vendedor) return
    setEnviando(true)
    setErroPedido('')
    const { data, error } = await supabase.rpc('criar_pedido', {
      p_vendedor: vendedor.id,
      p_itens: itens.map((i) => ({ produto_id: i.produto.id, quantidade: i.quantidade })),
    })
    setEnviando(false)
    if (error) {
      setErroPedido(traduzirPedido(error.message))
      return
    }
    sessionStorage.removeItem(chaveCarrinho)
    navigate(`/pedido/${String(data)}/ok`)
  }

  return (
    <section className="flex flex-col gap-5">
      <div className="vidro flex items-center gap-4 p-5">
        <Avatar nome={vendedor.nome_loja} url={vendedor.foto_url} tamanho={88} />
        <div>
          <h1 className="text-2xl font-extrabold text-marinho">{vendedor.nome_loja}</h1>
          <p className="text-suave">
            {vendedor.bairro} · {vendedor.categoria}
          </p>
        </div>
      </div>

      {vendedor.historia && (
        <div className="vidro p-5">
          <h2 className="mb-2 text-xl font-bold text-marinho">Conheça quem faz</h2>
          <p className="text-lg leading-relaxed">{vendedor.historia}</p>
        </div>
      )}

      <a
        className="btn btn-whats w-full"
        href={linkWhats(vendedor.whatsapp, 'Olá! Vi sua loja na Feira Vizinha e queria saber mais.')}
        target="_blank"
        rel="noopener noreferrer"
      >
        <IconeConversa />
        Falar no WhatsApp
      </a>

      <h2 className="text-2xl font-bold text-marinho">Produtos</h2>
      {produtos.length === 0 ? (
        <p className="vidro p-4 text-lg text-suave">Essa loja ainda não tem produtos.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {produtos.map((p) => {
            const qtd = Math.min(carrinho[p.id] ?? 0, p.quantidade)
            const esgotado = p.quantidade <= 0
            return (
              <li key={p.id} className="vidro flex items-center gap-3 p-3">
                {p.foto_url ? (
                  <img src={p.foto_url} alt={`Foto de ${p.nome}`} width={64} height={64} loading="lazy" className="h-16 w-16 shrink-0 rounded-xl object-cover" />
                ) : (
                  <div aria-hidden="true" className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-creme-2 font-bold text-marinho">
                    {iniciais(p.nome)}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-marinho">{p.nome}</p>
                  <p className="tabular text-lg font-semibold">{reais(p.preco)}</p>
                  {esgotado ? (
                    <span className="status status-recusado">Esgotado</span>
                  ) : (
                    <p className="tabular text-suave">{p.quantidade} disponíveis</p>
                  )}
                </div>
                {podeComprar && !esgotado && (
                  <div className="flex items-center gap-2">
                    {qtd > 0 && (
                      <>
                        <button type="button" aria-label={`Tirar ${p.nome}`} className="btn btn-vidro h-12 w-12 px-0" onClick={() => mudar(p, -1)}>
                          <IconeMenos />
                        </button>
                        <span className="tabular min-w-6 text-center text-lg font-bold" aria-live="polite">
                          {qtd}
                        </span>
                      </>
                    )}
                    <button
                      type="button"
                      data-testid={`btn-mais-${p.id}`}
                      aria-label={`Adicionar ${p.nome}`}
                      className="btn btn-principal h-12 w-12 px-0"
                      disabled={qtd >= p.quantidade}
                      onClick={() => mudar(p, 1)}
                    >
                      <IconeMais />
                    </button>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}

      {revisando && qtdTotal > 0 && (
        <section ref={revisaoRef} aria-labelledby="titulo-revisao" className="vidro flex scroll-mt-24 flex-col gap-3 p-5">
          <h2 id="titulo-revisao" className="text-2xl font-bold text-marinho">Seu pedido</h2>
          <ul className="flex flex-col gap-2">
            {itens.map((i) => (
              <li key={i.produto.id} className="flex justify-between gap-3">
                <span>
                  {i.quantidade} × {i.produto.nome}
                </span>
                <span className="tabular font-semibold">{reais(i.produto.preco * i.quantidade)}</span>
              </li>
            ))}
          </ul>
          <p className="tabular flex justify-between text-xl font-extrabold text-marinho">
            <span>Total</span>
            <span>{reais(total)}</span>
          </p>
          <Aviso tipo="erro">{erroPedido}</Aviso>
          <button type="button" data-testid="confirmar-pedido" className="btn btn-destaque w-full" disabled={enviando} onClick={confirmar}>
            {enviando ? 'Enviando…' : 'Confirmar pedido'}
          </button>
          <button type="button" className="btn btn-vidro w-full" onClick={() => setRevisando(false)}>
            Voltar aos produtos
          </button>
        </section>
      )}

      {podeComprar && qtdTotal > 0 && !revisando && (
        <div className="vidro-fixo fixed inset-x-0 bottom-0 z-20">
          <div className="mx-auto max-w-xl px-4 py-3">
            <button type="button" data-testid="ver-pedido" className="btn btn-destaque w-full" onClick={verPedido}>
              Ver pedido ({qtdTotal} {qtdTotal === 1 ? 'item' : 'itens'}) · <span className="tabular">{reais(total)}</span>
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
