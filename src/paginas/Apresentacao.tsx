// Página da apresentação ao vivo (projetor/notebook, 1366–1920 px): palco escuro com a marca,
// dois celulares de verdade (iframes do próprio app, um como cliente e outro como vendedora) e um painel
// lateral claro com o roteiro que acende conforme os requisitos acontecem.
// Os iframes dividem o mesmo localStorage: o pedido feito na esquerda aparece na direita na hora.
import '../componentes/apresentacao/apresentacao.css'
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject, type SyntheticEvent } from 'react'
import { listarEventos, recomecarDemo, simularCorridaUltimaUnidade, simularPedidoDeVizinho, numeroPedido } from '../dados/api'
import { ler } from '../dados/banco'
import { useAoVivo } from '../lib/dados'
import { hora } from '../lib/formato'
import type { Evento, TipoEvento } from '../lib/tipos'
import { Logo } from '../componentes/Marca'
import { IconeAtualizar, IconeCelular, IconeCheck, IconeRaio, IconeSacola, IconeTelaCheia } from '../componentes/icones'

// ---------- aparelhos ----------

const APARELHOS = [
  { id: 'cliente', src: '/?janela=cliente&como=ana', rotulo: 'Cliente · Ana', titulo: 'Celular da cliente Ana, app Feira Vizinha' },
  { id: 'vendedor', src: '/?janela=vendedor&como=marta', rotulo: 'Vendedora · Dona Marta', titulo: 'Celular da vendedora Dona Marta, app Feira Vizinha' },
] as const

const LOCAL_CLIENTE = { lat: -8.05, lng: -34.9, origem: 'bairro', bairro: 'Vila Nova' }

/** A cliente já abre em Vila Nova, com a vitrine (sem passar pela escolha de bairro). */
function prepararAparelhos(forcar = false) {
  try {
    if (forcar || !localStorage.getItem('fv:local:cliente')) localStorage.setItem('fv:local:cliente', JSON.stringify(LOCAL_CLIENTE))
  } catch {
    /* sem armazenamento: a cliente escolhe o bairro na tela */
  }
}

// Tela 390×844 (iPhone 14) + barra de status desenhada pela moldura + borda de 11 px.
const TELA_L = 390
const TELA_A = 844
const BORDA = 11
const MOLDURA_L = TELA_L + BORDA * 2
const MOLDURA_A = TELA_A + BORDA * 2
const VAO = 64 // entre os dois celulares, antes da escala
const ROTULO = 50 // rótulo acima do celular (não escala)

function useMidia(consulta: string) {
  const [bate, setBate] = useState(() => typeof window !== 'undefined' && window.matchMedia(consulta).matches)
  useEffect(() => {
    const m = window.matchMedia(consulta)
    const mudou = () => setBate(m.matches)
    mudou()
    m.addEventListener('change', mudou)
    return () => m.removeEventListener('change', mudou)
  }, [consulta])
  return bate
}

/** Escala dos celulares para caber na largura do palco e na altura da janela. */
function useEscala(ref: RefObject<HTMLElement | null>, quantos: number, desktop: boolean) {
  const [escala, setEscala] = useState(0.8)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const calcular = () => {
      const estilo = getComputedStyle(el)
      const largura = el.clientWidth - parseFloat(estilo.paddingLeft) - parseFloat(estilo.paddingRight)
      const altura = desktop ? el.clientHeight - parseFloat(estilo.paddingTop) - parseFloat(estilo.paddingBottom) : window.innerHeight * 0.9
      const porAltura = (altura - ROTULO) / MOLDURA_A
      const porLargura = largura / (MOLDURA_L * quantos + VAO * (quantos - 1))
      setEscala(Math.max(0.3, Math.min(1, porAltura, porLargura)))
    }
    calcular()
    const ro = new ResizeObserver(calcular)
    ro.observe(el)
    window.addEventListener('resize', calcular)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', calcular)
    }
  }, [ref, quantos, desktop])
  return escala
}

function useRelogio() {
  const [agora, setAgora] = useState(() => new Date())
  useEffect(() => {
    const t = setInterval(() => setAgora(new Date()), 15_000)
    return () => clearInterval(t)
  }, [])
  return agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
}

function BarraStatus() {
  const relogio = useRelogio()
  return (
    <div className="celular-status" aria-hidden="true">
      <span className="tabular">{relogio}</span>
      <span className="celular-ilha" />
      <span className="flex items-center gap-1.5">
        <svg width="18" height="12" viewBox="0 0 18 12" fill="currentColor"><rect x="0" y="8" width="3" height="4" rx="1" /><rect x="5" y="5.5" width="3" height="6.5" rx="1" /><rect x="10" y="3" width="3" height="9" rx="1" /><rect x="15" y="0" width="3" height="12" rx="1" /></svg>
        <svg width="16" height="12" viewBox="0 0 16 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M1.5 4.2a9.5 9.5 0 0 1 13 0M4 7a5.8 5.8 0 0 1 8 0" /><circle cx="8" cy="10" r="1.2" fill="currentColor" stroke="none" /></svg>
        <svg width="27" height="13" viewBox="0 0 27 13" fill="none"><rect x=".75" y=".75" width="22.5" height="11.5" rx="3.5" stroke="currentColor" strokeOpacity=".4" strokeWidth="1.5" /><rect x="3" y="3" width="15" height="7" rx="1.8" fill="currentColor" /><path d="M25 4.5v4" stroke="currentColor" strokeOpacity=".4" strokeWidth="1.6" strokeLinecap="round" /></svg>
      </span>
    </div>
  )
}

function Celular({ src, titulo, rotulo, numero, escala }: { src: string; titulo: string; rotulo: string; numero: string; escala: number }) {
  const [carregou, setCarregou] = useState(false)
  function aoCarregar(ev: SyntheticEvent<HTMLIFrameElement>) {
    setCarregou(true)
    // Mesma origem: some com a barra de rolagem dentro do celular, como num aparelho de verdade.
    try {
      const doc = ev.currentTarget.contentDocument
      if (doc && !doc.getElementById('sem-barra')) {
        const s = doc.createElement('style')
        s.id = 'sem-barra'
        s.textContent = 'html{scrollbar-width:none}html::-webkit-scrollbar{display:none}'
        doc.head.appendChild(s)
      }
    } catch {
      /* outra origem: deixa como está */
    }
  }
  return (
    <figure className="m-0 flex flex-col items-center" style={{ gap: ROTULO - 36 }}>
      <figcaption className="rotulo-celular palco-vidro">
        <span className="numero mono">{numero}</span>
        {rotulo}
      </figcaption>
      <div style={{ width: MOLDURA_L * escala, height: MOLDURA_A * escala }}>
        <div className="celular" style={{ width: MOLDURA_L, height: MOLDURA_A, transform: `scale(${escala})` }}>
          <div className="celular-tela">
            <BarraStatus />
            <iframe className="celular-iframe" src={src} title={titulo} onLoad={aoCarregar} />
            <div className="celular-carregando" style={{ opacity: carregou ? 0 : 1, pointerEvents: carregou ? 'none' : 'auto' }} aria-hidden="true">
              <Logo tamanho={64} />
            </div>
          </div>
        </div>
      </div>
    </figure>
  )
}

// ---------- roteiro ----------

const ROTEIRO: { codigo: string; titulo: string; tipos: TipoEvento[]; dica: string }[] = [
  { codigo: 'RF01', titulo: 'Cadastro de loja e produtos', tipos: ['produto_salvo', 'loja_salva'], dica: 'No celular da Dona Marta, cadastre ou edite um produto no Estoque.' },
  { codigo: 'RF02', titulo: 'Busca por proximidade', tipos: ['busca'], dica: 'No celular da Ana, busque “marmita” ou toque numa categoria.' },
  { codigo: 'RNF01', titulo: 'Endereço protegido', tipos: ['busca'], dica: 'A busca mostra só o bairro e “~0,5 km”, nunca a rua de quem vende.' },
  { codigo: 'RF03', titulo: 'Fazer pedido', tipos: ['pedido_criado'], dica: 'Ana abre a loja da Dona Marta, põe uma marmita na sacola e faz o pedido.' },
  { codigo: 'RF04', titulo: 'Status do pedido', tipos: ['status_mudou'], dica: 'Dona Marta aceita o pedido. O status muda na hora no celular da Ana.' },
  { codigo: 'RF05', titulo: 'Baixa automática de estoque', tipos: ['estoque_baixou'], dica: 'Ao aceitar, o estoque cai sozinho. Mostre em Estoque.' },
  { codigo: 'BUG-001', titulo: 'Bug do estoque corrigido', tipos: ['esgotado_bloqueado'], dica: 'Use a cena “Corrida pela última unidade”: o 2º aceite é bloqueado e o estoque nunca fica negativo.' },
  { codigo: 'v1.1', titulo: 'Avaliação do vizinho', tipos: ['avaliacao'], dica: 'Com o pedido entregue, a Ana dá a nota em Meus pedidos.' },
]

const CODIGO_EVENTO: Record<TipoEvento, string> = {
  produto_salvo: 'RF01',
  loja_salva: 'RF01',
  busca: 'RF02',
  pedido_criado: 'RF03',
  status_mudou: 'RF04',
  estoque_baixou: 'RF05',
  esgotado_bloqueado: 'BUG-001',
  avaliacao: 'v1.1',
}

function Roteiro({ eventos }: { eventos: Evento[] }) {
  const feitos = ROTEIRO.map((r) => eventos.some((e) => r.tipos.includes(e.tipo)))
  const total = feitos.filter(Boolean).length
  const proximo = feitos.indexOf(false)
  return (
    <section className="painel-secao" aria-labelledby="titulo-roteiro">
      <div className="mb-2 flex items-center justify-between gap-3">
        <h3 id="titulo-roteiro" className="painel-titulo m-0">Requisitos</h3>
        <span className="tabular text-[12px] font-semibold text-[#475569]">{total} de {ROTEIRO.length} feitos</span>
      </div>
      <div className="painel-barra mb-2.5" role="progressbar" aria-label="Requisitos mostrados" aria-valuemin={0} aria-valuemax={ROTEIRO.length} aria-valuenow={total}>
        <span style={{ width: `${(total / ROTEIRO.length) * 100}%` }} />
      </div>
      <ol className="m-0 flex list-none flex-col gap-0.5 p-0">
        {ROTEIRO.map((r, i) => {
          const feito = feitos[i]
          const eProximo = i === proximo
          return (
            <li key={r.codigo} className={`req ${feito ? 'req-feito' : ''} ${eProximo ? 'req-proximo' : ''}`} aria-current={eProximo ? 'step' : undefined}>
              <span className="req-marca" aria-hidden="true">{feito && <IconeCheck tamanho={14} />}</span>
              <span className="min-w-0">
                <span className="req-codigo">{r.codigo}</span> <span className="req-titulo">{r.titulo}</span>
              </span>
              {feito ? <span className="req-selo">feito</span> : <span className="sr-only">ainda não</span>}
              {eProximo && <span className="req-dica"><span className="font-semibold text-[#172033]">Próximo: </span>{r.dica}</span>}
            </li>
          )
        })}
      </ol>
    </section>
  )
}

// ---------- cenas ----------

function Cenas({ aoRecomecar }: { aoRecomecar: () => void }) {
  const [aviso, setAviso] = useState('')
  const [confirmando, setConfirmando] = useState(false)
  useEffect(() => {
    if (!aviso) return
    const t = setTimeout(() => setAviso(''), 9000)
    return () => clearTimeout(t)
  }, [aviso])
  // Produto que a corrida vai usar (o de menor estoque da Dona Marta), para a explicação dizer a verdade.
  const alvo = useAoVivo(() => {
    const p = ler().produtos.filter((x) => x.vendedor_id === 'v-marta' && x.quantidade > 0).sort((a, b) => a.quantidade - b.quantidade)[0]
    return p ? { nome: p.nome, quantidade: p.quantidade } : null
  })
  const explicaCorrida = !alvo
    ? 'A Dona Marta está sem estoque. Recomece a demonstração para repor.'
    : alvo.nome.startsWith('Feijoada') && alvo.quantidade === 1
      ? 'Dois clientes pedem a última feijoada. Aceite os dois no celular da Dona Marta: só o primeiro passa.'
      : `Dois clientes pedem as ${alvo.quantidade} unidades restantes de “${alvo.nome}”. Aceite os dois: só o primeiro passa.`

  function pedidoVizinho() {
    const p = simularPedidoDeVizinho()
    setAviso(p ? `Pedido ${numeroPedido(p.numero)} de ${p.cliente_nome} chegou no celular da Dona Marta.` : 'A Dona Marta está sem estoque. Recomece a demonstração.')
  }
  function corrida() {
    const r = simularCorridaUltimaUnidade()
    setAviso(r ? `Dois pedidos de “${r.produto}” chegaram. Abra Pedidos no celular da Dona Marta e aceite os dois.` : 'A Dona Marta está sem estoque. Recomece a demonstração.')
  }
  function recomecar() {
    aoRecomecar()
    setConfirmando(false)
    setAviso('Demonstração recomeçada: dados de exemplo de volta e celulares recarregados.')
  }

  return (
    <section className="painel-secao" aria-labelledby="titulo-cenas">
      <h3 id="titulo-cenas" className="painel-titulo">Cenas</h3>
      <div className="flex flex-col gap-2">
        <button type="button" className="cena cena-simples" onClick={pedidoVizinho}>
          <span className="cena-icone" aria-hidden="true"><IconeSacola tamanho={17} /></span>
          <span className="cena-titulo">Chegar pedido de um vizinho</span>
        </button>
        <button type="button" className="cena" onClick={corrida} disabled={!alvo}>
          <span className="cena-icone" aria-hidden="true"><IconeRaio tamanho={17} /></span>
          <span className="cena-titulo">Corrida pela última unidade <span className="mono text-[12px] font-semibold text-[#8f3a10]">CT06</span></span>
          <span className="cena-texto">{explicaCorrida}</span>
        </button>
      </div>

      <p className={`m-0 text-[12.5px] leading-snug text-[#166534] ${aviso ? 'mt-2.5' : ''}`} role="status" aria-live="polite">{aviso}</p>

      <div className="mt-2.5">
        {confirmando ? (
          <div className="rounded-[10px] bg-[#fbe5e3] p-3" role="group" aria-labelledby="pergunta-recomecar">
            <p id="pergunta-recomecar" className="m-0 text-[13px] leading-snug font-medium text-[#7f1616]">
              Apagar o que foi feito ao vivo (pedidos, produtos, avaliações) e voltar aos dados de exemplo?
            </p>
            <div className="mt-2.5 flex gap-2">
              <button type="button" className="botao-painel botao-painel-perigo" onClick={recomecar} autoFocus>Sim, recomeçar</button>
              <button type="button" className="botao-painel" onClick={() => setConfirmando(false)}>Cancelar</button>
            </div>
          </div>
        ) : (
          <button type="button" className="botao-painel w-full" onClick={() => setConfirmando(true)}>
            <IconeAtualizar tamanho={16} /> Recomeçar demonstração
          </button>
        )}
      </div>
    </section>
  )
}

// ---------- ao vivo ----------

function AoVivo({ eventos }: { eventos: Evento[] }) {
  return (
    <section className="painel-secao painel-aovivo" aria-labelledby="titulo-aovivo">
      <h3 id="titulo-aovivo" className="painel-titulo">
        <span className="pulso" aria-hidden="true" /> Ao vivo
      </h3>
      {eventos.length === 0 ? (
        <p className="m-0 text-[13px] text-[#475569]">Nada ainda. Comece buscando “marmita” no celular da Ana.</p>
      ) : (
        <ol className="m-0 list-none p-0" role="log" aria-live="polite" aria-relevant="additions" aria-label="Últimos acontecimentos">
          {eventos.map((e) => (
            <li key={e.id} className="evento">
              <time className="evento-hora" dateTime={e.em}>{hora(e.em)}</time>
              <span className="min-w-0">
                <span className="evento-codigo">{CODIGO_EVENTO[e.tipo]}</span>
                <span className="block text-[13px] leading-snug">{e.texto}</span>
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}

/** Projetor: tela cheia esconde a barra do navegador (F11 também serve). */
function BotaoTelaCheia() {
  const [cheia, setCheia] = useState(false)
  useEffect(() => {
    const mudou = () => setCheia(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', mudou)
    return () => document.removeEventListener('fullscreenchange', mudou)
  }, [])
  if (typeof document !== 'undefined' && !document.fullscreenEnabled) return null
  return (
    <button type="button" className="botao-icone-painel" aria-label={cheia ? 'Sair da tela cheia' : 'Tela cheia'} aria-pressed={cheia} title={cheia ? 'Sair da tela cheia' : 'Tela cheia (para o projetor)'}
      onClick={() => (cheia ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {})}>
      <IconeTelaCheia tamanho={18} />
    </button>
  )
}

function Painel({ eventos, aoRecomecar }: { eventos: Evento[]; aoRecomecar: () => void }) {
  return (
    <aside className="painel h-full" aria-label="Roteiro da demonstração">
      <header className="painel-cabecalho">
        <div className="flex min-w-0 items-center gap-2">
          <Logo tamanho={26} />
          <h2 className="m-0 truncate text-[14px] font-[650] tracking-[.005em]">Roteiro da demonstração</h2>
        </div>
        <BotaoTelaCheia />
      </header>
      <div className="painel-corpo">
        <div className="painel-topo">
          <Roteiro eventos={eventos} />
          <Cenas aoRecomecar={aoRecomecar} />
        </div>
        <AoVivo eventos={eventos.slice(0, 30)} />
      </div>
      <footer className="flex-none truncate border-t border-[rgb(23_32_51/11%)] px-4 py-2 text-[11px] text-[#475569]">
        Dados fictícios · Guilda Digital · Engenharia de Software
      </footer>
    </aside>
  )
}

// ---------- palco ----------

function Legenda({ numero, titulo, children }: { numero: string; titulo: string; children: ReactNode }) {
  return (
    <li className="grid grid-cols-[1.75rem_1fr] gap-x-3 gap-y-1">
      <span className="mono row-span-2 grid size-7 place-items-center rounded-full bg-marca text-[.7rem] font-bold text-[#fffaf6]">{numero}</span>
      <span className="text-[1rem] font-extrabold tracking-[-.01em] text-white">{titulo}</span>
      <span className="text-[.9rem] leading-snug text-[#a3a3a3]">{children}</span>
    </li>
  )
}

function NotaAoVivo({ evento }: { evento: Evento | undefined }) {
  return (
    <div className="palco-nota palco-vidro max-w-[22rem] rounded-[1.5rem] p-5" aria-hidden="true">
      <p className="m-0 flex items-center gap-2 text-[.7rem] font-black tracking-[.2em] text-[#fdba8c] uppercase">
        <IconeCelular tamanho={16} /> {evento ? `Agora · ${hora(evento.em)}` : 'Tudo pronto'}
      </p>
      <p key={evento?.id ?? 'vazio'} className="palco-nota-texto m-0 mt-2.5 text-[1.05rem] leading-snug font-bold tracking-[-.015em] text-white">
        {evento ? evento.texto : 'Os dois celulares estão ligados no mesmo banco. O que um faz, o outro vê.'}
      </p>
    </div>
  )
}

export default function Apresentacao() {
  // Antes do primeiro desenho (e portanto antes dos iframes carregarem).
  useState(() => {
    prepararAparelhos()
    return true
  })
  const desktop = useMidia('(min-width: 1100px)')
  const soUm = useMidia('(max-width: 639px)')
  const [ativo, setAtivo] = useState<'cliente' | 'vendedor'>('cliente')
  const [geracao, setGeracao] = useState(0)
  const eventos = useAoVivo(() => listarEventos())
  const centro = useRef<HTMLDivElement>(null)
  const escala = useEscala(centro, soUm ? 1 : 2, desktop)

  useEffect(() => {
    const antes = document.title
    document.title = 'Feira Vizinha · Apresentação ao vivo'
    return () => {
      document.title = antes
    }
  }, [])

  function recomecar() {
    recomecarDemo()
    try {
      localStorage.removeItem('fv:sacola:cliente')
    } catch {
      /* nada a limpar */
    }
    prepararAparelhos(true)
    setGeracao((g) => g + 1) // remonta os iframes na tela inicial de cada um
  }

  return (
    <div className="palco relative flex flex-col overflow-hidden min-[1100px]:fixed min-[1100px]:inset-0 min-[1100px]:grid min-[1100px]:grid-cols-[clamp(15rem,19vw,24rem)_minmax(0,1fr)_clamp(21rem,24vw,25rem)] min-[1100px]:grid-rows-[minmax(0,1fr)] min-[1100px]:overflow-hidden">
      <div className="palco-grade" aria-hidden="true" />
      <div className="palco-brilho palco-brilho-1" aria-hidden="true" />
      <div className="palco-brilho palco-brilho-2" aria-hidden="true" />

      {/* esquerda: marca e legenda */}
      <div className="relative flex min-w-0 flex-col gap-8 px-6 pt-8 pb-4 min-[1100px]:justify-between min-[1100px]:py-10 min-[1100px]:pr-2 min-[1100px]:pl-10">
        <div className="flex flex-col items-start">
          <p className="palco-selo m-0">
            <span className="palco-pulso" aria-hidden="true" /> Ao vivo · modo demonstração
          </p>
          <h1 className="palco-marca m-0 mt-7 text-[clamp(3.25rem,4.7vw,6rem)]" aria-label="Feira Vizinha">
            Feira<br />
            <span>Vizinha</span>
          </h1>
          <p className="m-0 mt-6 max-w-[20rem] text-[clamp(1.15rem,1.45vw,1.6rem)] leading-[1.25] font-bold tracking-[-.035em] text-white">
            A feira do bairro, agora no celular.
          </p>

        <ul className="m-0 mt-[clamp(2rem,6vh,4rem)] flex list-none flex-col gap-4 p-0" aria-label="Os dois aparelhos">
          <Legenda numero="01" titulo="Cliente · Ana">Mora em Vila Nova. Busca perto de casa e faz o pedido.</Legenda>
          <Legenda numero="02" titulo="Vendedora · Dona Marta">Faz marmitas. Recebe, aceita e o estoque baixa sozinho.</Legenda>
        </ul>
        </div>

        <div className="hidden min-[1100px]:block">
          <NotaAoVivo evento={eventos[0]} />
        </div>
      </div>

      {/* centro: os dois celulares */}
      <div ref={centro} className="relative flex min-w-0 flex-col items-center justify-center px-4 py-6 min-[1100px]:px-6">
        {soUm && (
          <div className="mb-4 flex gap-2" role="group" aria-label="Qual celular mostrar">
            {APARELHOS.map((a) => (
              <button key={a.id} type="button" aria-pressed={ativo === a.id} onClick={() => setAtivo(a.id)}
                className={`rounded-full px-4 py-2 text-sm font-bold ${ativo === a.id ? 'bg-white text-[#0d0d0f]' : 'palco-vidro text-white'}`}>
                {a.rotulo}
              </button>
            ))}
          </div>
        )}
        <div className="flex items-start justify-center" style={{ gap: VAO * escala }}>
          {APARELHOS.map((a, i) => (
            <div key={`${a.id}-${geracao}`} className={soUm && ativo !== a.id ? 'hidden' : ''}>
              <Celular src={a.src} titulo={a.titulo} rotulo={a.rotulo} numero={`0${i + 1}`} escala={escala} />
            </div>
          ))}
        </div>
      </div>

      {/* direita: painel do apresentador */}
      <div className="relative min-h-0 px-4 pb-8 min-[1100px]:p-0">
        <div className="mx-auto max-w-[34rem] overflow-hidden rounded-2xl shadow-[0_30px_80px_-30px_rgb(0_0_0/80%)] min-[1100px]:h-full min-[1100px]:max-w-none min-[1100px]:rounded-none min-[1100px]:shadow-[-30px_0_80px_-20px_rgb(0_0_0/55%)]">
          <Painel eventos={eventos} aoRecomecar={recomecar} />
        </div>
      </div>
    </div>
  )
}
