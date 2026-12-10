import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { listarNotificacoes, marcarLidas } from '../dados/api'
import { useAoVivo } from '../lib/dados'
import { plural, tempoRelativo } from '../lib/formato'
import { useSessao } from '../lib/sessao'
import type { Notificacao, TipoNotificacao } from '../lib/tipos'
import { CabecalhoTela, useToast, Vazio } from '../componentes/ui'
import { IconeAvancar, IconeCaixa, IconeEstrela, IconeRelogio, IconeSacola } from '../componentes/icones'

const ICONE: Record<TipoNotificacao, typeof IconeSacola> = {
  pedido_novo: IconeSacola,
  status: IconeRelogio,
  avaliacao: IconeEstrela,
  estoque: IconeCaixa,
}

const TIPO: Record<TipoNotificacao, string> = {
  pedido_novo: 'Pedido novo',
  status: 'Status do pedido',
  avaliacao: 'Avaliação',
  estoque: 'Estoque',
}

/** Re-renderiza a cada minuto para o "há 3 min" não ficar parado. */
function useRelogio() {
  const [agora, setAgora] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 60_000)
    return () => clearInterval(t)
  }, [])
  return agora
}

function Item({ n, agora, aoAbrir }: { n: Notificacao; agora: number; aoAbrir: (n: Notificacao) => void }) {
  const Icone = ICONE[n.tipo] ?? IconeSacola
  const nova = !n.lida
  return (
    <li>
      <button type="button" onClick={() => aoAbrir(n)}
        className={`flex w-full items-start gap-3.5 px-4 py-4 text-left transition-colors hover:bg-papel-2/60 active:bg-papel-2 ${nova ? 'bg-marca-suave/35' : ''}`}>
        <span className={`relative mt-0.5 grid h-11 w-11 shrink-0 place-items-center rounded-full ${nova ? 'bg-marca text-white' : 'bg-papel-2 text-suave'}`}>
          <Icone tamanho={20} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="flex items-baseline justify-between gap-3">
            <span className={`min-w-0 leading-snug ${nova ? 'font-extrabold text-tinta' : 'font-bold text-tinta/85'}`}>
              <span className="sr-only">{nova ? 'Novo. ' : ''}{TIPO[n.tipo]}: </span>
              {n.titulo}
            </span>
            <time dateTime={n.criado_em} className={`tabular shrink-0 text-[.8125rem] ${nova ? 'font-bold text-marca-escuro' : 'text-fraco'}`}>
              {tempoRelativo(n.criado_em, agora)}
            </time>
          </span>
          <span className="line-clamp-2 text-[.9375rem] leading-snug text-suave">{n.texto}</span>
        </span>
        <span className="mt-3 text-fraco"><IconeAvancar tamanho={18} /></span>
      </button>
    </li>
  )
}

function Grupo({ titulo, lista, agora, aoAbrir }: { titulo: string; lista: Notificacao[]; agora: number; aoAbrir: (n: Notificacao) => void }) {
  return (
    <section className="flex flex-col gap-3" aria-label={titulo}>
      <h2 className="sobretitulo px-1">{titulo}</h2>
      <ul className="cartao divide-y divide-linha overflow-hidden">
        {lista.map((n) => <Item key={n.id} n={n} agora={agora} aoAbrir={aoAbrir} />)}
      </ul>
    </section>
  )
}

export default function Notificacoes() {
  const { perfil } = useSessao()
  const navigate = useNavigate()
  const toast = useToast()
  const agora = useRelogio()
  const lista = useAoVivo(() => listarNotificacoes())
  const novas = lista.filter((n) => !n.lida)
  const anteriores = lista.filter((n) => n.lida)
  const vendedor = perfil?.papel === 'vendedor'

  function abrir(n: Notificacao) {
    if (!n.lida) marcarLidas([n.id])
    navigate(n.link)
  }

  function marcarTodas() {
    marcarLidas()
    toast({ tipo: 'ok', texto: novas.length === 1 ? 'Aviso marcado como lido.' : 'Todos os avisos marcados como lidos.' })
  }

  return (
    <section className="entra flex flex-col gap-6">
      <CabecalhoTela titulo="Avisos" />

      <div className="-mt-3 flex min-h-11 items-center justify-between gap-3">
        <p aria-live="polite" className="text-[.9375rem] text-suave">
          {lista.length === 0 ? 'Nenhum aviso ainda.' : novas.length ? `${plural(novas.length, 'aviso novo', 'avisos novos')}.` : 'Você está em dia.'}
        </p>
        {novas.length > 0 && (
          <button type="button" className="btn btn-fantasma btn-sm -mr-2 text-marca" onClick={marcarTodas}>Marcar todas como lidas</button>
        )}
      </div>

      {lista.length === 0 ? (
        <Vazio
          titulo={vendedor ? 'Pedidos novos aparecem aqui na hora' : 'Seus avisos de pedido aparecem aqui'}
          texto={vendedor
            ? 'Quando um vizinho fizer um pedido, o aviso chega aqui e no sino lá em cima. Produtos com estoque atraem mais pedidos.'
            : 'Quando a vendedora aceitar seu pedido, o aviso aparece aqui. Depois, também avisamos quando ficar pronto.'}
          acao={vendedor
            ? <Link to="/painel/estoque" className="btn btn-linha btn-sm">Ver meu estoque</Link>
            : <Link to="/" className="btn btn-linha btn-sm">Ver quem vende perto</Link>}
        />
      ) : (
        <div className="flex flex-col gap-7">
          {novas.length > 0 && <Grupo titulo="Novas" lista={novas} agora={agora} aoAbrir={abrir} />}
          {anteriores.length > 0 && <Grupo titulo="Anteriores" lista={anteriores} agora={agora} aoAbrir={abrir} />}
          <p className="px-1 text-sm text-fraco">
            Só avisamos do que é seu: pedidos, status e avaliações. Dá para mudar isso em{' '}
            <Link to="/conta" className="font-bold text-marca underline-offset-4 hover:underline">Conta</Link>.
          </p>
        </div>
      )}
    </section>
  )
}
