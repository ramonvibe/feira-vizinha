import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom'
import { avaliarPedido, mensagemDe, numeroPedido, obterPedido, obterVendedor } from '../dados/api'
import { useDados } from '../lib/dados'
import { dataHora, hora, linkWhats, reais, tempoRelativo } from '../lib/formato'
import { useSessao } from '../lib/sessao'
import { EXPLICA_STATUS, FLUXO_STATUS, ROTULO_STATUS, type Pedido as TipoPedido, type StatusPedido, type Vendedor } from '../lib/tipos'
import { Aviso, ErroCarga, Esqueleto, Foto, SeloStatus } from '../componentes/ui'
import { IconeAvancar, IconeCheck, IconeConversa, IconeEstrela, IconeMoto, IconeLoja, IconeX } from '../componentes/icones'
import { generoDe } from '../componentes/conta/texto'

type PedidoTela = TipoPedido & { whatsapp: string }

export default function Pedido() {
  const { id = '' } = useParams()
  const [busca] = useSearchParams()
  const novo = busca.get('novo') === '1'
  const { perfil } = useSessao()
  const carga = useDados(async () => {
    const pedido = await obterPedido(id)
    const loja = await obterVendedor(pedido.vendedor_id, null).then((d) => d.vendedor, () => null)
    return { pedido, loja }
  }, [id])

  // Anuncia a troca de status para quem usa leitor de tela (a vendedora muda no outro celular).
  const [anuncio, setAnuncio] = useState('')
  const statusAntes = useRef<StatusPedido | null>(null)
  const status = carga.dados?.pedido.status ?? null
  const numero = carga.dados ? numeroPedido(carga.dados.pedido.numero) : ''
  useEffect(() => {
    if (!status) return
    if (statusAntes.current && statusAntes.current !== status) {
      setAnuncio(`Pedido ${numero}: ${EXPLICA_STATUS[status]}`)
    }
    statusAntes.current = status
  }, [status, numero])

  // "Avaliar" na lista de pedidos abre direto no cartão de nota.
  const { hash } = useLocation()
  const carregou = !carga.carregando
  useEffect(() => {
    if (!carregou || hash !== '#avaliar') return
    const t = setTimeout(() => document.getElementById('avaliar')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 120)
    return () => clearTimeout(t)
  }, [carregou, hash])

  if (carga.carregando) return <Esqueleto linhas={4} altura="h-28" />
  if (carga.erro || !carga.dados) {
    return (
      <section className="flex flex-col gap-4 entra">
        <h1 className="titulo-tela">Pedido</h1>
        <ErroCarga texto={carga.erro ?? 'Não achamos esse pedido.'} aoTentar={carga.recarregar} />
        <Link to="/pedidos" className="btn btn-linha self-start">Ver meus pedidos</Link>
      </section>
    )
  }

  const { pedido, loja } = carga.dados
  const ehVendedor = perfil?.papel === 'vendedor'
  const dono = loja?.dono ?? pedido.vendedor_nome
  const ativo = pedido.status !== 'entregue' && pedido.status !== 'recusado'

  return (
    <section className="flex flex-col gap-6 entra">
      <p className="sr-only" aria-live="polite" role="status">{anuncio}</p>

      {novo && !ehVendedor ? (
        <Celebracao dono={dono} pedido={pedido} />
      ) : (
        <header className="flex flex-col gap-3">
          <p className="sobretitulo">{ehVendedor ? `Pedido de ${pedido.cliente_nome}` : pedido.vendedor_nome}</p>
          <div className="flex items-end justify-between gap-3">
            <h1 className="titulo-tela">
              <span className="sr-only">Pedido </span>
              <span className="mono text-[2.5rem] tracking-[-.04em]">{numeroPedido(pedido.numero)}</span>
            </h1>
            <SeloStatus status={pedido.status} />
          </div>
          <p className="text-sm font-semibold text-suave">Feito {tempoRelativo(pedido.criado_em)} · {dataHora(pedido.criado_em)}</p>
        </header>
      )}

      {pedido.status === 'recusado' ? (
        <Recusado pedido={pedido} dono={dono} ehVendedor={ehVendedor} />
      ) : (
        <LinhaDoTempo pedido={pedido} dono={dono} ehVendedor={ehVendedor} />
      )}

      {pedido.status === 'entregue' && !ehVendedor && <Avaliar pedido={pedido} dono={dono} />}

      {ativo && !ehVendedor && <Combinar pedido={pedido} dono={dono} />}

      <Resumo pedido={pedido} loja={loja} ehVendedor={ehVendedor} />

      {ehVendedor ? (
        <Link to="/painel/pedidos" className="btn btn-escuro">
          Abrir no painel de pedidos <IconeAvancar tamanho={20} />
        </Link>
      ) : (
        !ativo && pedido.whatsapp && (
          <a className="btn btn-linha" href={linkWhats(pedido.whatsapp, `Olá, ${dono}! Sobre o pedido ${numeroPedido(pedido.numero)} da Feira Vizinha:`)} target="_blank" rel="noreferrer">
            <IconeConversa tamanho={20} /> Falar no WhatsApp
          </a>
        )
      )}

      {!ehVendedor && (
        <Link to="/pedidos" className="self-center text-sm font-bold text-marca underline-offset-4 hover:underline">
          Ver todos os meus pedidos
        </Link>
      )}

    </section>
  )
}

function Celebracao({ dono, pedido }: { dono: string; pedido: PedidoTela }) {
  const g = generoDe(dono)
  return (
    <header className="flex flex-col items-center gap-4 pt-2 text-center">
      <span className="grid size-20 place-items-center rounded-full bg-marca text-white shadow-[var(--sombra-marca)]" style={{ animation: 'entra 620ms var(--ease-saida) both' }}>
        <IconeCheck tamanho={42} />
      </span>
      <div className="flex flex-col gap-2">
        <h1 className="titulo-tela">Pedido enviado para {dono}</h1>
        <p className="apoio mx-auto">
          {pedido.status === 'recebido' ? `${g.ela} recebe o aviso agora e confirma em instantes.` : EXPLICA_STATUS[pedido.status]}
        </p>
      </div>
      <div className="cartao flex w-full items-center justify-between gap-3 px-5 py-4 text-left">
        <div className="flex flex-col gap-1">
          <p className="text-xs font-black tracking-[.18em] text-suave uppercase">Número do pedido</p>
          <p className="mono text-[2.25rem] leading-none font-black tracking-[-.03em]">{numeroPedido(pedido.numero)}</p>
        </div>
        <SeloStatus status={pedido.status} />
      </div>
    </header>
  )
}

function LinhaDoTempo({ pedido, dono, ehVendedor }: { pedido: PedidoTela; dono: string; ehVendedor: boolean }) {
  const atual = FLUXO_STATUS.indexOf(pedido.status)
  const quando = (s: StatusPedido) => pedido.historico.find((h) => h.status === s)?.em
  const terminou = pedido.status === 'entregue'
  const g = generoDe(dono)
  const explica: Record<StatusPedido, string> = ehVendedor
    ? { ...EXPLICA_STATUS, recebido: 'Chegou agora. Aceite no painel para baixar o estoque.', aceito: 'Você aceitou. Avise quando ficar pronto.', pronto: 'Pronto. Combine a entrega com o cliente.' }
    : EXPLICA_STATUS
  const proximo: Record<StatusPedido, string> = ehVendedor ? { recebido: '', aceito: '', pronto: '', entregue: '', recusado: '' } : {
    recebido: `${g.ela} já recebeu o aviso no celular`,
    aceito: `${g.ela} avisa quando ficar pronto`,
    pronto: pedido.retirada === 'retirar' ? 'Combine a hora de buscar' : 'Combine a hora da entrega',
    entregue: '',
    recusado: '',
  }

  return (
    <div className="cartao flex flex-col gap-1 p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="titulo-cartao">Andamento</h2>
        {!terminou && (
          <span className="inline-flex items-center gap-2 text-xs font-bold text-suave">
            <span className="pulso" /> Atualiza sozinho
          </span>
        )}
      </div>
      <ol className="flex flex-col">
        {FLUXO_STATUS.map((s, i) => {
          const feito = i < atual || (terminou && i === atual)
          const agora = i === atual && !terminou
          const em = quando(s)
          const ultimo = i === FLUXO_STATUS.length - 1
          return (
            <li key={s} className="relative flex gap-4" aria-current={agora ? 'step' : undefined}>
              <div className="flex flex-col items-center">
                <span
                  className={`relative z-10 grid size-9 shrink-0 place-items-center rounded-full transition-colors duration-500 ${
                    feito ? 'bg-marca text-white' : agora ? 'bg-marca-suave ring-2 ring-marca' : 'bg-superficie ring-2 ring-papel-3'
                  }`}
                >
                  {feito ? <IconeCheck tamanho={18} /> : agora ? <span className="pulso size-2.5" /> : <span className="size-2 rounded-full bg-papel-3" />}
                </span>
                {!ultimo && <span aria-hidden="true" className={`w-0.5 flex-1 ${i < atual ? 'bg-marca' : 'bg-papel-3'}`} />}
              </div>
              <div className={`flex min-w-0 flex-1 flex-col gap-1 ${ultimo ? 'pb-0' : 'pb-6'} pt-1.5`}>
                <div className="flex items-baseline justify-between gap-3">
                  <p className={`font-extrabold ${feito || agora ? 'text-tinta' : 'text-fraco'} ${agora ? 'text-lg' : ''}`}>
                    {ROTULO_STATUS[s]}
                    {feito && <span className="sr-only"> (feito)</span>}
                    {agora && <span className="sr-only"> (agora)</span>}
                  </p>
                  <span className="tabular text-sm font-semibold text-suave">{em ? hora(em) : ''}</span>
                </div>
                {agora && (
                  <div className="flex flex-col gap-1">
                    <p className="text-[.9375rem] leading-snug text-suave">{explica[s]}</p>
                    {proximo[s] && <p className="text-sm font-bold text-marca-escuro">{proximo[s]}</p>}
                  </div>
                )}
                {terminou && ultimo && <p className="text-[.9375rem] text-suave">{EXPLICA_STATUS.entregue}</p>}
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

function Recusado({ pedido, dono, ehVendedor }: { pedido: PedidoTela; dono: string; ehVendedor: boolean }) {
  const recebido = pedido.historico.find((h) => h.status === 'recebido')?.em
  const recusado = pedido.historico.find((h) => h.status === 'recusado')?.em
  return (
    <div className="cartao flex flex-col gap-4 p-5">
      <div className="flex items-start gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-ruim-suave text-ruim">
          <IconeX tamanho={22} />
        </span>
        <div className="flex flex-col gap-1">
          <h2 className="titulo-cartao">{ehVendedor ? 'Você recusou este pedido' : `${dono} não pôde atender desta vez`}</h2>
          <p className="apoio">
            {ehVendedor ? 'O cliente foi avisado. Nada saiu do estoque.' : 'Nada foi cobrado: o pagamento só é combinado depois do aceite.'}
          </p>
        </div>
      </div>
      <dl className="tabular grid grid-cols-2 gap-3 rounded-2xl bg-papel p-3 text-sm">
        <div><dt className="font-semibold text-suave">Recebido</dt><dd className="font-extrabold">{recebido ? hora(recebido) : '—'}</dd></div>
        <div><dt className="font-semibold text-suave">Recusado</dt><dd className="font-extrabold">{recusado ? hora(recusado) : '—'}</dd></div>
      </dl>
      {!ehVendedor && (
        <Link to="/" className="btn btn-marca">
          Ver outras lojas perto <IconeAvancar tamanho={20} />
        </Link>
      )}
    </div>
  )
}

function Combinar({ pedido, dono }: { pedido: PedidoTela; dono: string }) {
  const g = generoDe(dono)
  const itens = pedido.itens.map((i) => `${i.quantidade} × ${i.nome}`).join(', ')
  const mensagem = `Olá, ${dono}! Fiz o pedido ${numeroPedido(pedido.numero)} na Feira Vizinha: ${itens}. Total ${reais(pedido.total)}. Podemos combinar o pagamento e a ${pedido.retirada === 'retirar' ? 'retirada' : 'entrega'}?`
  return (
    <div className="cartao flex flex-col gap-4 p-5">
      <div className="flex flex-col gap-1">
        <h2 className="titulo-cartao">Combine com {g.a} {g.vendedora}</h2>
        <p className="apoio">
          Você paga direto a {g.ela_}, por <strong className="font-bold text-tinta">Pix ou dinheiro</strong>. Sem taxa do app.
          {' '}A mensagem já vai com o número do pedido.
        </p>
      </div>
      {pedido.whatsapp ? (
        <a className="btn btn-whats" href={linkWhats(pedido.whatsapp, mensagem)} target="_blank" rel="noreferrer">
          <IconeConversa tamanho={20} /> Falar no WhatsApp
        </a>
      ) : (
        <Aviso tipo="info">Esta loja ainda não informou o WhatsApp.</Aviso>
      )}
      <p className="text-sm text-suave">Precisa cancelar? É só avisar {g.ela_} pelo WhatsApp.</p>
    </div>
  )
}

function Resumo({ pedido, loja, ehVendedor }: { pedido: PedidoTela; loja: Vendedor | null; ehVendedor: boolean }) {
  return (
    <div className="cartao flex flex-col gap-4 p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="titulo-cartao">Resumo</h2>
        <span className="mono text-sm font-bold text-suave">{numeroPedido(pedido.numero)}</span>
      </div>

      {ehVendedor ? (
        <p className="font-bold">{pedido.cliente_nome}</p>
      ) : (
        <Link to={`/vendedor/${pedido.vendedor_id}`} className="group -mx-2 flex items-center gap-3 rounded-2xl p-2 transition-colors hover:bg-papel">
          <Foto url={loja?.foto_url ?? null} nome={pedido.vendedor_nome} className="size-12 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="truncate font-extrabold">{pedido.vendedor_nome}</p>
            <p className="text-sm text-suave">{loja ? `${loja.dono} · ${loja.bairro}` : 'Ver loja'}</p>
          </div>
          <span className="text-suave transition-transform group-hover:translate-x-0.5"><IconeAvancar tamanho={20} /></span>
        </Link>
      )}

      <hr className="divisor" />

      <ul className="flex flex-col gap-2.5">
        {pedido.itens.map((i) => (
          <li key={i.produto_id} className="flex items-baseline justify-between gap-3">
            <span className="min-w-0">
              <span className="tabular font-extrabold">{i.quantidade} ×</span> {i.nome}
              <span className="tabular block text-sm text-suave">{reais(i.preco)} cada</span>
            </span>
            <span className="tabular font-bold">{reais(i.preco * i.quantidade)}</span>
          </li>
        ))}
      </ul>

      <div className="flex items-baseline justify-between gap-3 border-t border-dashed border-linha-forte pt-3">
        <span className="font-extrabold">Total</span>
        <span className="tabular text-2xl font-black tracking-[-.03em]">{reais(pedido.total)}</span>
      </div>

      <div className="flex items-center gap-3 rounded-2xl bg-papel p-3">
        <span className="text-marca">{pedido.retirada === 'retirar' ? <IconeLoja tamanho={22} /> : <IconeMoto tamanho={22} />}</span>
        <div className="text-[.9375rem]">
          <p className="font-bold">{pedido.retirada === 'retirar' ? (ehVendedor ? 'Cliente vai buscar' : 'Você vai buscar') : 'Entrega combinada'}</p>
          <p className="text-suave">Endereço e hora pelo WhatsApp.</p>
        </div>
      </div>

      {pedido.observacao && (
        <div className="flex flex-col gap-1">
          <p className="text-sm font-bold text-suave">Observação</p>
          <p className="rounded-2xl bg-papel p-3 text-[.9375rem] leading-relaxed">“{pedido.observacao}”</p>
        </div>
      )}
    </div>
  )
}

const SENTIDO_NOTA = ['', 'Não gostei', 'Podia ser melhor', 'Bom', 'Muito bom', 'Excelente']

function Avaliar({ pedido, dono }: { pedido: PedidoTela; dono: string }) {
  const [nota, setNota] = useState(0)
  const [comentario, setComentario] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [enviada, setEnviada] = useState<number | null>(null)

  if (pedido.avaliado && enviada === null) return null

  if (enviada !== null) {
    return (
      <div className="cartao flex flex-col items-start gap-3 p-5 entra" role="status">
        <span className="grid size-11 place-items-center rounded-full bg-bom-suave text-bom"><IconeCheck tamanho={22} /></span>
        <h2 className="titulo-cartao">Obrigado pela nota {enviada}!</h2>
        <p className="apoio">Ela já aparece na loja e ajuda outros vizinhos a escolher. {dono} também recebe o aviso.</p>
        <Link to={`/vendedor/${pedido.vendedor_id}`} className="text-sm font-bold text-marca underline-offset-4 hover:underline">Ver a loja</Link>
      </div>
    )
  }

  async function enviar() {
    if (nota < 1) return
    setEnviando(true)
    setErro(null)
    try {
      await avaliarPedido(pedido.id, nota, comentario)
      setEnviada(nota)
    } catch (e) {
      setErro(mensagemDe(e))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <form id="avaliar" className="cartao flex flex-col gap-4 p-5" onSubmit={(e) => { e.preventDefault(); void enviar() }}>
      <div className="flex flex-col gap-1">
        <h2 className="titulo-cartao">Como foi?</h2>
        <p className="apoio">Sua nota ajuda os vizinhos a escolher e mostra {generoDe(dono).ao} {dono} o que deu certo.</p>
      </div>
      <fieldset className="flex flex-col gap-2">
        <legend className="sr-only">Nota de 1 a 5</legend>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              aria-label={`Nota ${n} de 5`}
              aria-pressed={nota === n}
              onClick={() => setNota(n)}
              className={`grid size-12 place-items-center rounded-full transition-[color,transform] duration-200 active:scale-90 ${n <= nota ? 'text-marca' : 'text-fraco hover:text-marca'}`}
            >
              <IconeEstrela tamanho={34} cheio={n <= nota} />
            </button>
          ))}
        </div>
        <p className="min-h-6 text-[.9375rem] font-bold text-tinta" aria-live="polite">
          {nota ? `${nota} de 5 · ${SENTIDO_NOTA[nota]}` : <span className="font-semibold text-suave">Toque numa estrela</span>}
        </p>
      </fieldset>
      <div>
        <label htmlFor="comentario" className="rotulo">Quer contar mais? <span className="font-semibold text-suave">(opcional)</span></label>
        <textarea id="comentario" className="campo" maxLength={280} value={comentario} onChange={(e) => setComentario(e.target.value)} placeholder="Ex.: chegou quentinho e bem servido" />
      </div>
      {erro && <Aviso tipo="erro">{erro}</Aviso>}
      <button type="submit" className="btn btn-marca" disabled={nota < 1 || enviando}>
        {enviando ? 'Enviando…' : 'Enviar avaliação'}
      </button>
    </form>
  )
}
