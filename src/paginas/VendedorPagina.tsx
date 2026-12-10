import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { alternarFavorito, ehFavorito, obterVendedor } from '../dados/api'
import { useAoVivo, useDados } from '../lib/dados'
import { linkWhats, plural, reais, tempoRelativo } from '../lib/formato'
import { useLocal } from '../lib/local'
import { definirQuantidade, esvaziarSacola, lerSacola, totalSacola, useSacola, type Sacola } from '../lib/sacola'
import { useSessao } from '../lib/sessao'
import type { Avaliacao, Produto, Vendedor } from '../lib/tipos'
import { IconeCalendario, IconeConversa, IconeCoracao, IconeEstrela, IconeMais, IconeRelogio, IconeSacola, IconeVoltar } from '../componentes/icones'
import { Aviso, ErroCarga, Foto, Nota, Quantidade, useToast } from '../componentes/ui'

export default function VendedorPagina() {
  const { id = '' } = useParams()
  const { local } = useLocal()
  const carga = useDados(() => obterVendedor(id, local), [id, local?.lat, local?.lng])
  const sacola = useSacola()
  const [params] = useSearchParams()
  const produtoAlvo = params.get('produto')

  // Veio da faixa "Saindo agora": rola até o produto tocado.
  const pronto = carga.dados !== null
  useEffect(() => {
    if (!pronto || !produtoAlvo) return
    const el = document.getElementById(`produto-${produtoAlvo}`)
    el?.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }, [pronto, produtoAlvo])

  if (carga.carregando) return <EsqueletoLoja />
  if (carga.erro || !carga.dados) {
    return (
      <section className="flex flex-col gap-4 entra">
        <BotaoVoltarSimples />
        <ErroCarga texto={carga.erro ?? 'Não deu para abrir a loja.'} aoTentar={carga.recarregar} />
      </section>
    )
  }

  const { vendedor: v, produtos, avaliacoes, nota, pedidosEntregues, distancia } = carga.dados
  const daLoja = sacola?.vendedor_id === v.id ? sacola : null
  const disponiveis = produtos.filter((p) => p.quantidade > 0).length

  return (
    <section className="flex flex-col gap-8 entra">
      <Capa v={v} />

      <header className="-mt-2 flex flex-col gap-2.5">
        <h1 className="titulo-tela">{v.nome_loja}</h1>
        <p className="font-semibold text-tinta">Feito por {v.dono}</p>
        <p className="text-[.9375rem] text-suave">
          {v.categoria} · {v.bairro}
          {distancia ? <> · <span className="tabular">{distancia}</span></> : null}
        </p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <Nota nota={nota} quantidade={avaliacoes.length} />
          {pedidosEntregues > 0 && (
            <>
              <span aria-hidden="true" className="text-fraco">·</span>
              <span className="text-sm font-semibold text-suave">{plural(pedidosEntregues, 'pedido entregue', 'pedidos entregues')}</span>
            </>
          )}
        </div>
        <p className="mt-1 inline-flex items-center gap-2 self-start rounded-full bg-papel-2 px-3 py-1.5 text-sm font-semibold text-tinta">
          <span className="text-suave"><IconeRelogio tamanho={16} /></span>
          {v.horario}
        </p>
      </header>

      <QuemFaz v={v} />

      <section aria-labelledby="titulo-produtos" className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 id="titulo-produtos" className="titulo-secao">{v.categoria === 'Serviços' ? 'Serviços' : 'Para pedir'}</h2>
          <p className="text-sm text-suave">
            {produtos.length === 0 ? 'Nada cadastrado ainda.' : `${plural(disponiveis, 'disponível', 'disponíveis')} de ${produtos.length}`}
          </p>
        </div>
        <AvisoOutraSacola sacola={sacola} lojaId={v.id} />
        {produtos.length === 0 ? (
          <p className="apoio">{v.dono} ainda não colocou produtos. Pergunte pelo WhatsApp o que tem hoje.</p>
        ) : (
          <ul className="flex flex-col gap-3 entra-lista">
            {produtos.map((p) => (
              <li key={p.id}>
                <CartaoProduto p={p} v={v} destacado={p.id === produtoAlvo} quantidade={daLoja?.itens.find((i) => i.produto_id === p.id)?.quantidade ?? 0} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <Avaliacoes lista={avaliacoes} nota={nota} />

      <section aria-labelledby="titulo-whats" className="flex flex-col gap-3">
        <h2 id="titulo-whats" className="titulo-secao">Alguma dúvida?</h2>
        <p className="apoio">Pergunte direto para {v.dono}: sabor, encomenda, horário de retirada.</p>
        <a
          href={linkWhats(v.whatsapp, `Oi, ${v.dono}! Vi a ${v.nome_loja} na Feira Vizinha e queria tirar uma dúvida.`)}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-whats w-full"
        >
          <IconeConversa tamanho={22} /> Falar no WhatsApp
          <span className="sr-only">(abre em nova aba)</span>
        </a>
      </section>

      {daLoja && <BarraSacola sacola={daLoja} />}
    </section>
  )
}

function BotaoVoltarSimples() {
  const navigate = useNavigate()
  return (
    <button type="button" onClick={() => navigate(-1)} className="btn btn-fantasma btn-sm -ml-3 self-start text-suave">
      <IconeVoltar tamanho={20} /> Voltar
    </button>
  )
}

/** Foto da loja em largura total; voltar e favoritar em vidro por cima da foto. */
function Capa({ v }: { v: Vendedor }) {
  const navigate = useNavigate()
  const toast = useToast()
  const { perfil } = useSessao()
  const favorito = useAoVivo(() => (perfil ? ehFavorito(v.id) : false))

  function favoritar() {
    if (!perfil) {
      navigate('/entrar', { state: { de: `/vendedor/${v.id}` } })
      return
    }
    const agora = alternarFavorito(v.id)
    toast({
      texto: agora ? `${v.nome_loja} está nos seus favoritos.` : 'Tirada dos favoritos.',
      tipo: 'ok',
      acao: { rotulo: 'Desfazer', fazer: () => alternarFavorito(v.id) },
    })
  }

  function voltar() {
    if (window.history.length > 1) navigate(-1)
    else navigate('/')
  }

  return (
    <div className="relative -mx-1">
      <Foto url={v.foto_url} nome={v.nome_loja} alt={`Foto de ${v.nome_loja}`} className="aspect-[4/3] w-full rounded-[2rem] shadow-[0_24px_48px_-28px_rgb(23_32_51/60%)]" />
      <div className="absolute inset-x-3 top-3 flex items-center justify-between">
        <button type="button" onClick={voltar} aria-label="Voltar" className="vidro btn btn-icone text-tinta">
          <IconeVoltar tamanho={22} />
        </button>
        <button
          type="button"
          onClick={favoritar}
          aria-pressed={perfil ? favorito : undefined}
          aria-label={!perfil ? 'Entrar para salvar nos favoritos' : favorito ? 'Tirar dos favoritos' : 'Salvar nos favoritos'}
          className={`vidro btn btn-icone ${favorito ? 'text-marca' : 'text-tinta'}`}
        >
          <IconeCoracao tamanho={22} cheio={favorito} />
        </button>
      </div>
      <span className="vidro absolute bottom-3 left-3 rounded-full px-3 py-1.5 text-[.6875rem] font-extrabold tracking-[.14em] text-tinta uppercase">{v.categoria}</span>
    </div>
  )
}

const ANO_ATUAL = new Date().getFullYear()

function QuemFaz({ v }: { v: Vendedor }) {
  const anos = ANO_ATUAL - Number(v.desde)
  return (
    <section aria-labelledby="titulo-quem-faz" className="cartao flex flex-col gap-4 p-5">
      <div className="flex items-center gap-3">
        <Foto url={null} nome={v.dono} redonda className="size-12 shrink-0 text-base" />
        <div className="min-w-0">
          <p className="sobretitulo">Conheça quem faz</p>
          <h2 id="titulo-quem-faz" className="titulo-cartao">{v.dono}</h2>
        </div>
      </div>
      {v.historia && <p className="text-[1.0625rem] leading-relaxed text-tinta">{v.historia}</p>}
      <p className="inline-flex items-center gap-2 text-sm font-bold text-suave">
        <span className="text-marca"><IconeCalendario tamanho={18} /></span>
        Faz isso desde {v.desde}
        {anos >= 2 ? ` (${anos} anos)` : ''}
      </p>
    </section>
  )
}

function textoEstoque(q: number): { texto: string; escasso: boolean } {
  if (q === 1) return { texto: 'Última unidade', escasso: true }
  if (q === 2) return { texto: 'Últimas 2', escasso: true }
  return { texto: `${q} disponíveis`, escasso: false }
}

function CartaoProduto({ p, v, quantidade, destacado }: { p: Produto; v: Vendedor; quantidade: number; destacado: boolean }) {
  const toast = useToast()
  const { perfil } = useSessao()
  const esgotado = p.quantidade === 0
  const estoque = textoEstoque(p.quantidade)
  const ehVendedor = perfil?.papel === 'vendedor'

  function mudar(n: number) {
    const anterior = lerSacola()
    const trocou = n > 0 && anterior !== null && anterior.vendedor_id !== v.id
    definirQuantidade(
      { id: v.id, nome: v.nome_loja },
      { produto_id: p.id, nome: p.nome, preco: p.preco, maximo: p.quantidade, foto_url: p.foto_url },
      n,
    )
    if (trocou && anterior) {
      toast({
        texto: `Sacola de ${anterior.vendedor_nome} trocada por esta.`,
        tipo: 'info',
        acao: { rotulo: 'Desfazer', fazer: () => restaurar(anterior) },
      })
    }
  }

  return (
    <article
      id={`produto-${p.id}`}
      className={`cartao flex flex-col gap-3 p-3 transition-shadow duration-700 ${destacado ? 'shadow-[0_0_0_2px_var(--color-marca),var(--sombra-cartao)]' : ''}`}
    >
      <div className="flex gap-3.5">
        <div className="relative shrink-0">
          <Foto url={p.foto_url} nome={p.nome} alt={p.nome} className={`size-[5.75rem] ${esgotado ? 'opacity-55 grayscale' : ''}`} />
          {esgotado && <span className="selo esgotado absolute bottom-1.5 left-1/2 -translate-x-1/2 px-2 text-[.625rem]">Esgotado</span>}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1 pt-0.5">
          <h3 className={`text-[1rem] leading-snug font-extrabold tracking-[-.015em] ${esgotado ? 'text-suave' : 'text-tinta'}`}>{p.nome}</h3>
          {p.descricao && <p className="line-clamp-2 text-sm leading-snug text-suave">{p.descricao}</p>}
        </div>
      </div>
      <div className="flex min-h-11 items-center justify-between gap-3 pl-1">
        <div className="flex min-w-0 flex-col">
          <p className="tabular leading-tight">
            <span className={`text-[1.0625rem] font-black ${esgotado ? 'text-suave' : 'text-tinta'}`}>{reais(p.preco)}</span>
            <span className="text-sm text-suave"> / {p.unidade}</span>
          </p>
          {esgotado ? (
            <p className="text-[.8125rem] font-semibold text-suave">Volta quando {v.dono} repor</p>
          ) : (
            <p className={`text-[.8125rem] font-bold ${estoque.escasso ? 'text-marca' : 'text-suave'}`}>{estoque.texto}</p>
          )}
        </div>
        {!esgotado && !ehVendedor && (
          quantidade > 0 ? (
            <Quantidade valor={quantidade} max={p.quantidade} aoMudar={mudar} rotulo={p.nome} />
          ) : (
            <button type="button" onClick={() => mudar(1)} className="btn btn-linha btn-sm min-h-11 shrink-0 pl-3" aria-label={`Adicionar ${p.nome} à sacola`}>
              <IconeMais tamanho={18} /> Adicionar
            </button>
          )
        )}
      </div>
    </article>
  )
}

/** Volta a sacola de outra loja que foi trocada (ação "Desfazer" do toast). */
function restaurar(anterior: Sacola) {
  esvaziarSacola()
  for (const item of anterior.itens) {
    definirQuantidade({ id: anterior.vendedor_id, nome: anterior.vendedor_nome }, item, item.quantidade)
  }
}

/** Avisa antes, em vez de surpreender: a sacola é de uma loja por vez. */
function AvisoOutraSacola({ sacola, lojaId }: { sacola: Sacola | null; lojaId: string }) {
  if (!sacola || sacola.vendedor_id === lojaId) return null
  const { itens } = totalSacola(sacola)
  return (
    <Aviso tipo="info">
      Sua sacola tem {plural(itens, 'item', 'itens')} de <strong className="font-extrabold">{sacola.vendedor_nome}</strong>. Como cada pedido é de uma loja só, ao adicionar daqui ela é trocada.
    </Aviso>
  )
}

function Estrelas({ nota }: { nota: number }) {
  return (
    <span className="inline-flex text-marca" role="img" aria-label={`${nota} de 5 estrelas`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} className={n <= nota ? '' : 'text-papel-3'}>
          <IconeEstrela tamanho={15} cheio />
        </span>
      ))}
    </span>
  )
}

function Avaliacoes({ lista, nota }: { lista: Avaliacao[]; nota: number | null }) {
  const [todas, setTodas] = useState(false)
  const visiveis = todas ? lista : lista.slice(0, 3)
  const contagem = [5, 4, 3, 2, 1].map((n) => ({ n, q: lista.filter((a) => a.nota === n).length }))

  return (
    <section aria-labelledby="titulo-avaliacoes" className="flex flex-col gap-4">
      <h2 id="titulo-avaliacoes" className="titulo-secao">O que os vizinhos dizem</h2>
      {lista.length === 0 || nota === null ? (
        <p className="apoio">Ainda sem avaliações. Quem recebe um pedido pode avaliar depois da entrega.</p>
      ) : (
        <>
          <div className="flex items-center gap-5">
            <div className="flex flex-col items-start gap-1.5">
              <p className="numero-grande text-[2.75rem]">{nota.toLocaleString('pt-BR', { minimumFractionDigits: 1 })}</p>
              <Estrelas nota={Math.round(nota)} />
              <p className="mt-1 text-sm text-suave">{plural(lista.length, 'avaliação', 'avaliações')}</p>
            </div>
            <ul className="flex flex-1 flex-col gap-1" aria-label="Avaliações por nota">
              {contagem.map(({ n, q }) => (
                <li key={n} className="flex items-center gap-2 text-xs font-bold text-suave">
                  <span className="tabular w-2">{n}</span>
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-papel-2">
                    <span className="block h-full rounded-full bg-marca" style={{ width: `${(q / lista.length) * 100}%` }} />
                  </span>
                  <span className="tabular w-5 text-right">{q}</span>
                  <span className="sr-only">avaliações com nota {n}</span>
                </li>
              ))}
            </ul>
          </div>
          <ul className="flex flex-col">
            {visiveis.map((a, i) => (
              <li key={a.id} className={`flex flex-col gap-1.5 py-4 ${i > 0 ? 'border-t border-linha' : ''}`}>
                <div className="flex items-center justify-between gap-3">
                  <p className="font-extrabold text-tinta">{a.cliente_nome}</p>
                  <p className="text-sm text-suave">{tempoRelativo(a.criado_em)}</p>
                </div>
                <Estrelas nota={a.nota} />
                {a.comentario && <p className="leading-relaxed text-tinta">{a.comentario}</p>}
              </li>
            ))}
          </ul>
          {lista.length > 3 && (
            <button type="button" className="btn btn-linha w-full" aria-expanded={todas} onClick={() => setTodas((t) => !t)}>
              {todas ? 'Mostrar só as recentes' : `Ver todas as ${lista.length} avaliações`}
            </button>
          )}
        </>
      )}
    </section>
  )
}

/** "Ver sacola" fixo, acima das abas, quando a sacola é desta loja. Vai num portal: a animação `entra` da tela
 * (transform) prenderia o `fixed` dentro da seção. */
function BarraSacola({ sacola }: { sacola: Sacola }) {
  const { itens, total } = totalSacola(sacola)
  return (
    <>
      <div aria-hidden="true" className="h-12" />
      {createPortal(
        <div className="pointer-events-none fixed inset-x-0 bottom-[5.25rem] z-20 mx-auto max-w-[30rem] px-4">
          <Link to="/sacola" className="btn btn-marca pointer-events-auto w-full justify-between px-5 entra">
            <span className="inline-flex items-center gap-2"><IconeSacola tamanho={22} /> Ver sacola</span>
            <span className="tabular text-[1rem] font-bold">
              {plural(itens, 'item', 'itens')} · {reais(total)}
            </span>
          </Link>
        </div>,
        document.body,
      )}
    </>
  )
}

function EsqueletoLoja() {
  return (
    <section role="status" aria-label="Carregando a loja" className="flex flex-col gap-5">
      <div className="esqueleto -mx-1 aspect-[4/3] rounded-[2rem]" />
      <div className="esqueleto h-9 w-4/5" />
      <div className="esqueleto h-5 w-2/5" />
      <div className="esqueleto h-5 w-3/5" />
      <div className="esqueleto mt-3 h-40 rounded-[1.5rem]" />
      <div className="esqueleto h-32 rounded-[1.5rem]" />
    </section>
  )
}
