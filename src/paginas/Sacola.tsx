// Sacola ("/sacola"): revisar itens, escolher retirada ou entrega e fazer o pedido (RF03).
// O estoque é conferido de novo com a loja; se mudou, o item avisa e o máximo se ajusta (fluxo A3).
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { criarPedido, mensagemDe, obterVendedor } from '../dados/api'
import { JANELA } from '../dados/sessao'
import { useDados } from '../lib/dados'
import { plural, reais } from '../lib/formato'
import { useLocal } from '../lib/local'
import { definirQuantidade, esvaziarSacola, useSacola, type ItemSacola, type Sacola as TipoSacola } from '../lib/sacola'
import { useSessao } from '../lib/sessao'
import type { Retirada, VendedorDetalhe } from '../lib/tipos'
import { EscolhaRetirada } from '../componentes/sacola/EscolhaRetirada'
import { LinhaItem, type Situacao } from '../componentes/sacola/LinhaItem'
import { Aviso, CabecalhoTela, ErroCarga, Foto, useToast, Vazio } from '../componentes/ui'
import { IconeAvancar, IconeConversa, IconeDinheiro } from '../componentes/icones'

const MAX_OBS = 200
const CHAVE_RASCUNHO = `fv:sacola-rascunho:${JANELA}`

// Retirada e observação sobrevivem a ir entrar e voltar (ou a uma interrupção).
interface Rascunho {
  retirada: Retirada
  observacao: string
}
function lerRascunho(): Rascunho {
  try {
    const v = sessionStorage.getItem(CHAVE_RASCUNHO)
    if (v) {
      const r = JSON.parse(v) as Partial<Rascunho>
      return { retirada: r.retirada === 'entregar' ? 'entregar' : 'retirar', observacao: (r.observacao ?? '').slice(0, MAX_OBS) }
    }
  } catch {
    /* sem rascunho */
  }
  return { retirada: 'retirar', observacao: '' }
}

/** "à Dona Marta" / "ao Seu Antônio". */
function aQuem(dono: string): string {
  return /^(seu|sr\.?)\s/i.test(dono) ? `ao ${dono}` : `à ${dono}`
}

interface Linha {
  item: ItemSacola
  preco: number
  maximo: number
  situacao: Situacao
}

function montarLinhas(sacola: TipoSacola, loja: VendedorDetalhe | null): Linha[] {
  return sacola.itens.map((item) => {
    if (!loja) return { item, preco: item.preco, maximo: item.maximo, situacao: { tipo: 'ok' } }
    const p = loja.produtos.find((x) => x.id === item.produto_id)
    if (!p) return { item, preco: item.preco, maximo: 0, situacao: { tipo: 'saiu' } }
    const situacao: Situacao = p.quantidade <= 0 ? { tipo: 'esgotado' } : item.quantidade > p.quantidade ? { tipo: 'pouco', restam: p.quantidade } : { tipo: 'ok' }
    return { item, preco: p.preco, maximo: Math.max(0, p.quantidade), situacao }
  })
}

export default function Sacola() {
  const sacola = useSacola()
  if (!sacola) {
    return (
      <section className="entra flex flex-col gap-6">
        <CabecalhoTela titulo="Sua sacola" />
        <Vazio
          titulo="Sua sacola está vazia"
          texto="Abra uma barraca perto de você e toque no + dos produtos. Eles aparecem aqui para você revisar antes de pedir."
          acao={<Link to="/" className="btn btn-marca mt-1">Ver vendedores perto de mim</Link>}
        />
      </section>
    )
  }
  return <SacolaCheia sacola={sacola} />
}

function SacolaCheia({ sacola }: { sacola: TipoSacola }) {
  const navigate = useNavigate()
  const toast = useToast()
  const { perfil } = useSessao()
  const { local } = useLocal()
  const loja = useDados(() => obterVendedor(sacola.vendedor_id, local), [sacola.vendedor_id, local?.lat, local?.lng])

  const [rascunho, setRascunho] = useState(lerRascunho)
  const [enviando, setEnviando] = useState(false)
  const [erroPedido, setErroPedido] = useState<string | null>(null)
  const refErro = useRef<HTMLDivElement>(null)

  useEffect(() => {
    try {
      sessionStorage.setItem(CHAVE_RASCUNHO, JSON.stringify(rascunho))
    } catch {
      /* só não lembra */
    }
  }, [rascunho])

  useEffect(() => {
    if (erroPedido) refErro.current?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, [erroPedido])

  const detalhe = loja.dados
  const vendedor = detalhe?.vendedor ?? null
  const linhas = montarLinhas(sacola, detalhe)
  const problemas = linhas.filter((l) => l.situacao.tipo !== 'ok')
  const qtdItens = linhas.reduce((n, l) => n + l.item.quantidade, 0)
  const total = linhas.reduce((c, l) => c + Math.round(l.preco * 100) * l.item.quantidade, 0) / 100
  const ehVendedor = perfil?.papel === 'vendedor'
  const pagaA = vendedor ? aQuem(vendedor.dono) : 'a quem vende'

  function mudar(l: Linha, n: number) {
    setErroPedido(null)
    const quem = { id: sacola.vendedor_id, nome: sacola.vendedor_nome }
    const { item } = l
    const base = { produto_id: item.produto_id, nome: item.nome, preco: l.preco, maximo: l.maximo, foto_url: item.foto_url }
    definirQuantidade(quem, base, n)
    if (Math.min(n, l.maximo) <= 0) {
      // Desfazer em vez de "tem certeza?": recoloca como estava.
      const antes = { ...base, preco: item.preco, maximo: Math.max(item.maximo, item.quantidade) }
      toast({ texto: 'Item removido', tipo: 'info', acao: { rotulo: 'Desfazer', fazer: () => definirQuantidade(quem, antes, item.quantidade) } })
    }
  }

  async function fazerPedido() {
    if (enviando) return
    if (!perfil) {
      navigate('/entrar', { state: { de: '/sacola' } })
      return
    }
    if (problemas.length > 0) {
      const el = document.getElementById(`item-${problemas[0].item.produto_id}`)
      el?.scrollIntoView({ block: 'center', behavior: 'smooth' })
      el?.focus({ preventScroll: true })
      setErroPedido(problemas.length === 1 ? 'Ajuste o item marcado para continuar.' : 'Ajuste os itens marcados para continuar.')
      return
    }
    setEnviando(true)
    setErroPedido(null)
    try {
      const pedido = await criarPedido({
        vendedor_id: sacola.vendedor_id,
        itens: sacola.itens.map((i) => ({ produto_id: i.produto_id, quantidade: i.quantidade })),
        retirada: rascunho.retirada,
        observacao: rascunho.observacao.trim(),
      })
      try {
        sessionStorage.removeItem(CHAVE_RASCUNHO)
      } catch {
        /* nada */
      }
      navigate(`/pedido/${pedido.id}?novo=1`)
      esvaziarSacola()
    } catch (e) {
      // Fluxo A3: a sacola fica como está e o estoque é lido de novo para mostrar o que ajustar.
      setErroPedido(mensagemDe(e))
      loja.recarregar()
      setEnviando(false)
    }
  }

  const rotuloBotao = !perfil ? 'Entrar para fazer o pedido' : enviando ? 'Enviando pedido…' : `Fazer pedido · ${reais(total)}`

  return (
    <>
      <section className="entra flex flex-col gap-7 pb-20">
        <CabecalhoTela titulo="Sua sacola" sobretitulo={plural(qtdItens, 'item', 'itens')} />

        {ehVendedor && (
          <Aviso tipo="info">
            <p>Conta de vendedor não faz pedido. Para comprar, saia e entre com uma conta de cliente.</p>
          </Aviso>
        )}

        {/* loja + itens + total: tudo o que vai no pedido, num só lugar */}
        <div className="flex flex-col gap-3">
          <Link to={`/vendedor/${sacola.vendedor_id}`} className="group flex items-center gap-3 rounded-[1.25rem] py-1 pr-1">
            <Foto url={vendedor?.foto_url ?? null} nome={sacola.vendedor_nome} className="size-14 shrink-0" />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-[.8125rem] font-semibold text-suave">Pedido para</span>
              <span className="titulo-cartao truncate">{sacola.vendedor_nome}</span>
              <span className="truncate text-sm text-suave">
                {vendedor ? [vendedor.dono, vendedor.bairro, detalhe?.distancia].filter(Boolean).join(' · ') : ' '}
              </span>
            </span>
            <span className="flex items-center gap-0.5 text-sm font-bold text-marca">
              Ver loja <IconeAvancar tamanho={18} />
            </span>
          </Link>

          {loja.erro && <ErroCarga texto={`Não deu para conferir o estoque. ${loja.erro}`} aoTentar={loja.recarregar} />}

          <div className="cartao flex flex-col gap-4 p-4">
            <ul aria-label="Itens da sacola" className="flex flex-col divide-y divide-linha">
              {linhas.map((l) => (
                <LinhaItem key={l.item.produto_id} item={l.item} preco={l.preco} maximo={l.maximo} situacao={l.situacao} aoMudar={(n) => mudar(l, n)} />
              ))}
            </ul>
            <hr className="divisor" />
            <div className="flex items-end justify-between gap-3">
              <div className="flex flex-col gap-0.5">
                <p className="titulo-cartao">Total</p>
                <p className="text-sm text-suave">{plural(qtdItens, 'item', 'itens')} · sem taxa</p>
              </div>
              <p className="numero-grande text-tinta" aria-live="polite">
                <span className="sr-only">Total: </span>
                {reais(total)}
              </p>
            </div>
          </div>
          <Link to={`/vendedor/${sacola.vendedor_id}`} className="btn btn-fantasma btn-sm self-start text-marca">
            Adicionar mais coisas da loja
          </Link>
        </div>

        <EscolhaRetirada
          valor={rascunho.retirada}
          aoMudar={(retirada) => setRascunho((r) => ({ ...r, retirada }))}
          dono={vendedor?.dono ?? 'quem vende'}
          bairro={vendedor?.bairro ?? null}
          horario={vendedor?.horario ?? null}
        />

        <div className="flex flex-col">
          <label htmlFor="observacao" className="rotulo">
            Observação <span className="font-semibold text-suave">(opcional)</span>
          </label>
          <textarea
            id="observacao"
            className="campo"
            rows={3}
            maxLength={MAX_OBS}
            placeholder="Ex.: sem cebola, pego às 12h30"
            value={rascunho.observacao}
            onChange={(e) => {
              const observacao = e.target.value.slice(0, MAX_OBS)
              setRascunho((r) => ({ ...r, observacao }))
            }}
            aria-describedby="observacao-ajuda"
          />
          <p id="observacao-ajuda" className="ajuda flex justify-between gap-3">
            <span>{vendedor?.dono ?? 'Quem vende'} lê junto com o pedido.</span>
            <span className="tabular shrink-0">{rascunho.observacao.length}/{MAX_OBS}</span>
          </p>
        </div>

        {erroPedido && (
          <div ref={refErro}>
            <Aviso tipo="erro">
              <p>{erroPedido}</p>
              <p className="mt-1 text-sm font-medium">Sua sacola continua aqui. O estoque acima já está atualizado.</p>
            </Aviso>
          </div>
        )}

        {/* objeção respondida perto do botão: custo, pagamento, próximo passo */}
        <ul className="flex flex-col gap-3 rounded-[1.5rem] bg-papel-2 p-4 text-[.9375rem] leading-snug text-tinta">
          <li className="flex gap-3">
            <span className="mt-0.5 text-marca"><IconeDinheiro tamanho={20} /></span>
            <span>Você paga direto {pagaA}, por Pix ou dinheiro, na retirada ou entrega. <strong className="font-extrabold">Sem taxa.</strong></span>
          </li>
          <li className="flex gap-3">
            <span className="mt-0.5 text-marca"><IconeConversa tamanho={20} /></span>
            <span>Depois do pedido, vocês combinam pelo WhatsApp.</span>
          </li>
        </ul>
      </section>

      {/* botão fixo na zona do polegar: o fundo desce até o pé e as abas (z-30) ficam por cima.
          Fora da seção porque o "entra" anima transform (que prenderia o fixed). */}
      {!ehVendedor && (
        <div className="fixed inset-x-0 bottom-0 z-20 mx-auto max-w-[30rem] px-4">
          <div className="pointer-events-none -mx-4 h-5 bg-linear-to-t from-papel/90 to-transparent" />
          <div className="-mx-4 flex flex-col gap-1.5 bg-papel/90 px-4 pb-[5.25rem] backdrop-blur-md">
            <p className="text-center text-[.8125rem] font-semibold text-suave">
              Sem taxa · paga {rascunho.retirada === 'retirar' ? 'na retirada' : 'na entrega'}, por Pix ou dinheiro
            </p>
            <button type="button" className="btn btn-marca w-full" onClick={() => void fazerPedido()} disabled={enviando} aria-busy={enviando}>
              <span className="tabular">{rotuloBotao}</span>
            </button>
          </div>
        </div>
      )}
    </>
  )
}
