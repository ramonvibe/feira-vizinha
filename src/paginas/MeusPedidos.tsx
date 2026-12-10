import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { meusPedidos, numeroPedido, obterVendedor } from '../dados/api'
import { useDados } from '../lib/dados'
import { reais, tempoRelativo } from '../lib/formato'
import { definirQuantidade, esvaziarSacola, lerSacola, type Sacola } from '../lib/sacola'
import { EXPLICA_STATUS, type Pedido, type VendedorDetalhe } from '../lib/tipos'
import { CabecalhoTela, ErroCarga, Esqueleto, Foto, SeloStatus, useToast } from '../componentes/ui'
import { IconeAtualizar, IconeAvancar, IconeEstrela } from '../componentes/icones'
import { ProgressoPedido } from '../componentes/conta/ProgressoPedido'
import { resumoItens } from '../componentes/conta/texto'

type Aba = 'andamento' | 'anteriores'
const emAndamento = (p: Pedido) => p.status === 'recebido' || p.status === 'aceito' || p.status === 'pronto'

/** Devolve a sacola ao que era (usado no "Desfazer" do "Pedir de novo"). */
function restaurar(s: Sacola | null) {
  esvaziarSacola()
  if (!s) return
  for (const { quantidade, ...item } of s.itens) definirQuantidade({ id: s.vendedor_id, nome: s.vendedor_nome }, item, quantidade)
}

export default function MeusPedidos() {
  const navigate = useNavigate()
  const toast = useToast()
  const carga = useDados(async () => {
    const pedidos = await meusPedidos()
    const ids = [...new Set(pedidos.map((p) => p.vendedor_id))]
    const lojas = await Promise.all(ids.map((id) => obterVendedor(id, null).catch(() => null)))
    const porId: Record<string, VendedorDetalhe> = {}
    for (const l of lojas) if (l) porId[l.vendedor.id] = l
    return { pedidos, lojas: porId }
  }, [])
  const [escolhida, setEscolhida] = useState<Aba | null>(null)

  if (carga.carregando) return <section className="flex flex-col gap-6"><CabecalhoTela titulo="Meus pedidos" /><Esqueleto linhas={3} altura="h-36" /></section>
  if (carga.erro || !carga.dados) return <section className="flex flex-col gap-6"><CabecalhoTela titulo="Meus pedidos" /><ErroCarga texto={carga.erro ?? 'Não deu para carregar.'} aoTentar={carga.recarregar} /></section>

  const { pedidos, lojas } = carga.dados
  const andamento = pedidos.filter(emAndamento)
  const anteriores = pedidos.filter((p) => !emAndamento(p))
  const aba: Aba = escolhida ?? (andamento.length > 0 || anteriores.length === 0 ? 'andamento' : 'anteriores')
  const lista = aba === 'andamento' ? andamento : anteriores
  const entregues = anteriores.filter((p) => p.status === 'entregue').length

  function pedirDeNovo(p: Pedido) {
    const loja = lojas[p.vendedor_id]
    if (!loja) {
      toast({ tipo: 'erro', texto: 'Essa loja não está mais no app.' })
      return
    }
    const antes = lerSacola()
    const faltaram: string[] = []
    let colocados = 0
    for (const item of p.itens) {
      const prod = loja.produtos.find((x) => x.id === item.produto_id)
      if (!prod || prod.quantidade === 0) {
        faltaram.push(item.nome)
        continue
      }
      definirQuantidade(
        { id: loja.vendedor.id, nome: loja.vendedor.nome_loja },
        { produto_id: prod.id, nome: prod.nome, preco: prod.preco, maximo: prod.quantidade, foto_url: prod.foto_url },
        Math.min(item.quantidade, prod.quantidade),
      )
      colocados++
    }
    if (colocados === 0) {
      toast({ tipo: 'info', texto: `Esses itens esgotaram hoje. Veja o que ${loja.vendedor.dono} tem agora.` })
      navigate(`/vendedor/${loja.vendedor.id}`)
      return
    }
    const trocouLoja = antes && antes.vendedor_id !== loja.vendedor.id
    toast({
      tipo: 'ok',
      texto: faltaram.length ? `Na sacola. ${faltaram.join(', ')} esgotou.` : trocouLoja ? `Na sacola. A sacola de ${antes.vendedor_nome} foi trocada.` : 'Itens de novo na sacola.',
      acao: { rotulo: 'Desfazer', fazer: () => restaurar(antes) },
    })
    navigate('/sacola')
  }

  return (
    <section className="flex flex-col gap-5 entra">
      <CabecalhoTela titulo="Meus pedidos" sobretitulo={entregues ? `${entregues} ${entregues === 1 ? 'pedido entregue' : 'pedidos entregues'}` : undefined} />

      <div className="flex gap-2" role="group" aria-label="Filtrar pedidos">
        <button type="button" className="chip" aria-pressed={aba === 'andamento'} onClick={() => setEscolhida('andamento')}>
          Em andamento <span className="tabular opacity-70">{andamento.length}</span>
        </button>
        <button type="button" className="chip" aria-pressed={aba === 'anteriores'} onClick={() => setEscolhida('anteriores')}>
          Anteriores <span className="tabular opacity-70">{anteriores.length}</span>
        </button>
      </div>

      {lista.length === 0 ? (
        pedidos.length === 0 ? (
          <Vazio titulo="Seu primeiro pedido aparece aqui" texto="Escolha uma loja perto de você, monte a sacola e envie. Daqui você acompanha cada passo: recebido, aceito, pronto e entregue." />
        ) : aba === 'andamento' ? (
          <Vazio titulo="Nada a caminho agora" texto="Quando você fizer um pedido, ele aparece aqui e muda sozinho a cada passo da vendedora." />
        ) : (
          <Vazio titulo="Ainda sem pedidos anteriores" texto="Pedidos entregues ficam guardados aqui. Dá para pedir de novo com um toque." />
        )
      ) : (
        <ul className="flex flex-col gap-3 entra-lista">
          {lista.map((p) => (
            <li key={p.id}>
              <CartaoPedido pedido={p} foto={lojas[p.vendedor_id]?.vendedor.foto_url ?? null} aoPedirDeNovo={() => pedirDeNovo(p)} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function Vazio({ titulo, texto }: { titulo: string; texto: string }) {
  return (
    <div className="cartao flex flex-col items-start gap-3 p-6">
      <p className="titulo-cartao">{titulo}</p>
      <p className="apoio">{texto}</p>
      <Link to="/" className="btn btn-linha btn-sm mt-1">Ver lojas perto <IconeAvancar tamanho={18} /></Link>
    </div>
  )
}

function CartaoPedido({ pedido: p, foto, aoPedirDeNovo }: { pedido: Pedido; foto: string | null; aoPedirDeNovo: () => void }) {
  const ativo = emAndamento(p)
  const avaliar = p.status === 'entregue' && !p.avaliado
  const deNovo = p.status === 'entregue'
  return (
    <article className="cartao cartao-toque overflow-hidden">
      <Link to={`/pedido/${p.id}`} className="flex flex-col gap-3 p-4" aria-label={`Pedido ${numeroPedido(p.numero)}, ${p.vendedor_nome}`}>
        <div className="flex items-start gap-3">
          <Foto url={foto} nome={p.vendedor_nome} className="size-14 shrink-0" />
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <p className="titulo-cartao leading-tight">{p.vendedor_nome}</p>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <SeloStatus status={p.status} />
              <span className="text-sm text-suave">
                <span className="mono font-bold text-tinta">{numeroPedido(p.numero)}</span> · {tempoRelativo(p.criado_em)}
              </span>
            </div>
          </div>
        </div>
        <div className="flex items-end justify-between gap-3">
          <p className="min-w-0 text-[.9375rem] leading-snug text-suave">{resumoItens(p.itens)}</p>
          <p className="tabular shrink-0 text-lg font-black tracking-[-.02em]">{reais(p.total)}</p>
        </div>
        {ativo && (
          <div className="flex flex-col gap-2 rounded-2xl bg-papel p-3">
            <ProgressoPedido status={p.status} />
            <p className="text-sm font-semibold text-tinta">{EXPLICA_STATUS[p.status]}</p>
          </div>
        )}
      </Link>
      {(avaliar || deNovo) && (
        <div className="flex gap-2 border-t border-linha px-4 py-3">
          {avaliar && (
            <Link to={`/pedido/${p.id}#avaliar`} className="btn btn-linha btn-sm flex-1">
              <span className="text-marca"><IconeEstrela tamanho={18} cheio /></span> Avaliar
            </Link>
          )}
          {deNovo && (
            <button type="button" className="btn btn-fantasma btn-sm flex-1" onClick={aoPedirDeNovo}>
              <IconeAtualizar tamanho={18} /> Pedir de novo
            </button>
          )}
        </div>
      )}
    </article>
  )
}
