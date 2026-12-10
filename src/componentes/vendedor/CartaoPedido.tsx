import { useState } from 'react'
import { Link } from 'react-router-dom'
import { atualizarStatus, ErroApp, mensagemDe, numeroPedido } from '../../dados/api'
import { reais, tempoRelativo } from '../../lib/formato'
import type { Pedido, StatusPedido } from '../../lib/tipos'
import { IconeAlerta, IconeCaixa, IconeCheck, IconeConversa, IconeInfo, IconeMoto, IconeSacola } from '../icones'
import { SeloStatus } from '../ui'
import { primeiroNome } from './util'

interface Props {
  pedido: Pedido
  /** Chamado antes de mudar o status: a lista mantém o cartão à vista para a vendedora ver o resultado. */
  aoMexer?: (id: string) => void
  compacto?: boolean
}

interface Falha {
  codigo: string
  texto: string
}

/** "Feijoada no pote: tem 0, o pedido quer 1." a partir da frase do banco. */
function detalheFalta(texto: string, nome: string): string {
  const m = /tem (\d+), o pedido quer (\d+)/.exec(texto)
  return m ? `${nome}: tem ${m[1]}, o pedido quer ${m[2]}.` : texto
}

const CONFIRMA: Partial<Record<StatusPedido, string>> = {
  aceito: 'Aceito. O estoque já foi baixado e o cliente foi avisado.',
  pronto: 'Pronto. O cliente já recebeu o aviso para buscar.',
  entregue: 'Entregue. Pedido concluído.',
  recusado: 'Pedido recusado. O cliente foi avisado.',
}

/**
 * Cartão de um pedido recebido, com a ação certa para cada status (RF04) e o aceite que
 * baixa o estoque de uma vez só (RF05). Se faltar estoque, o erro aparece aqui dentro (BUG-001 corrigido).
 */
export default function CartaoPedido({ pedido: p, aoMexer, compacto = false }: Props) {
  const [salvando, setSalvando] = useState<StatusPedido | null>(null)
  const [falha, setFalha] = useState<Falha | null>(null)
  const [confirmarRecusa, setConfirmarRecusa] = useState(false)
  const [feito, setFeito] = useState<StatusPedido | null>(null)

  async function mudar(status: StatusPedido) {
    aoMexer?.(p.id)
    setSalvando(status)
    setFalha(null)
    try {
      await atualizarStatus(p.id, status)
      setFeito(status)
      setConfirmarRecusa(false)
    } catch (e) {
      setFalha({ codigo: e instanceof ErroApp ? e.codigo : 'erro', texto: mensagemDe(e) })
    } finally {
      setSalvando(null)
    }
  }

  // Qual item travou o aceite: o nome vem na mensagem do banco. Serve para o atalho "Repor estoque".
  const itemEmFalta = falha?.codigo === 'esgotado' ? (p.itens.find((i) => falha.texto.includes(`"${i.nome}"`)) ?? p.itens[0]) : null
  const ocupado = salvando !== null
  const nome = primeiroNome(p.cliente_nome)
  const aberto = p.status === 'recebido' || p.status === 'aceito' || p.status === 'pronto'

  return (
    <article className={`cartao flex flex-col gap-3.5 ${compacto ? 'p-4' : 'p-4 sm:p-5'}`} aria-labelledby={`ped-${p.id}`}>
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 id={`ped-${p.id}`} className="titulo-cartao truncate">{p.cliente_nome}</h3>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-sm text-suave">
            <span className="mono font-semibold text-tinta">{numeroPedido(p.numero)}</span>
            <span aria-hidden="true">·</span>
            <span>{tempoRelativo(p.criado_em)}</span>
          </p>
        </div>
        <span aria-live="polite"><SeloStatus status={p.status} /></span>
      </header>

      <ul className="flex flex-col gap-1.5" aria-label="Itens do pedido">
        {p.itens.map((i) => (
          <li key={i.produto_id} className="flex items-baseline gap-2 text-[1.0625rem] leading-snug">
            <span className="tabular min-w-7 font-black text-tinta">{i.quantidade}×</span>
            <span className="min-w-0 flex-1 text-tinta">{i.nome}</span>
            <span className="tabular text-sm text-suave">{reais(i.preco * i.quantidade)}</span>
          </li>
        ))}
      </ul>

      {p.observacao && (
        <div className="flex gap-2.5 rounded-2xl bg-aviso-suave px-3.5 py-3 text-aviso">
          <span className="mt-0.5"><IconeConversa tamanho={18} /></span>
          <p className="text-[.9375rem] leading-snug">
            <span className="block text-xs font-black tracking-[.14em] uppercase">Recado de {nome}</span>
            <span className="font-semibold text-tinta">“{p.observacao}”</span>
          </p>
        </div>
      )}

      <div className="flex items-center justify-between gap-3 border-t border-linha pt-3">
        <span className="inline-flex items-center gap-2 text-sm font-semibold text-suave">
          {p.retirada === 'entregar' ? <IconeMoto tamanho={18} /> : <IconeSacola tamanho={18} />}
          {p.retirada === 'entregar' ? 'Entregar na casa do cliente' : 'Cliente vem retirar'}
        </span>
        <span className="tabular text-lg font-black tracking-[-.03em] text-tinta">
          <span className="sr-only">Total </span>{reais(p.total)}
        </span>
      </div>

      {falha && (
        <div role="alert" className="aviso aviso-erro flex-col gap-3">
          <div className="flex gap-2.5">
            <span className="mt-0.5"><IconeAlerta tamanho={20} /></span>
            <div className="flex flex-col gap-1">
              {falha.codigo === 'esgotado' ? (
                <>
                  <p className="font-black">Não tem estoque para aceitar este pedido.</p>
                  <p className="font-semibold">Produto esgotado. Nada foi baixado.</p>
                  {itemEmFalta && <p className="text-sm font-medium opacity-90">{detalheFalta(falha.texto, itemEmFalta.nome)}</p>}
                </>
              ) : (
                <p>{falha.texto}</p>
              )}
            </div>
          </div>
          {itemEmFalta && (
            <div className="grid grid-cols-2 gap-2">
              <Link to={`/painel/estoque?repor=${itemEmFalta.produto_id}`} className="btn btn-escuro btn-sm min-h-11 px-3">
                <IconeCaixa tamanho={18} /> Repor
              </Link>
              <button type="button" className="btn btn-linha btn-sm min-h-11 px-3" onClick={() => setConfirmarRecusa(true)}>
                Recusar pedido
              </button>
            </div>
          )}
        </div>
      )}

      {feito && !falha && CONFIRMA[feito] && (
        <p role="status" className="flex items-center gap-2 text-sm font-bold text-bom">
          <IconeCheck tamanho={18} /> {CONFIRMA[feito]}
        </p>
      )}

      {p.status === 'recebido' && !confirmarRecusa && falha?.codigo !== 'esgotado' && (
        <div className="flex flex-col gap-2">
          <button type="button" data-testid="btn-aceitar" className="btn btn-marca w-full" disabled={ocupado} onClick={() => mudar('aceito')}>
            {salvando === 'aceito' ? 'Salvando…' : <><IconeCheck tamanho={20} /> Aceitar e baixar estoque</>}
          </button>
          <button type="button" data-testid="btn-recusar" className="btn btn-linha min-h-12 w-full" disabled={ocupado} onClick={() => setConfirmarRecusa(true)}>
            Recusar
          </button>
        </div>
      )}

      {p.status === 'recebido' && confirmarRecusa && (
        <div className="flex flex-col gap-3 rounded-2xl bg-papel-2 p-4">
          <p className="font-bold leading-snug text-tinta">
            Recusar o pedido de {nome}?
            <span className="mt-1 block text-[.9375rem] font-medium text-suave">
              {nome} recebe o aviso na hora. Depois de recusado, o pedido não volta.
            </span>
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-perigo min-h-12 flex-1" disabled={ocupado} onClick={() => mudar('recusado')}>
              {salvando === 'recusado' ? 'Salvando…' : 'Sim, recusar'}
            </button>
            <button type="button" className="btn btn-fantasma min-h-12" disabled={ocupado} onClick={() => setConfirmarRecusa(false)}>
              Voltar
            </button>
          </div>
        </div>
      )}

      {(p.status === 'aceito' || p.status === 'pronto') && (
        <button type="button" data-testid="btn-proximo" className="btn btn-escuro w-full" disabled={ocupado} onClick={() => mudar(p.status === 'aceito' ? 'pronto' : 'entregue')}>
          {salvando ? 'Salvando…' : p.status === 'aceito' ? 'Marcar como pronto' : 'Marcar como entregue'}
        </button>
      )}

      {!compacto && aberto && (
        <p className="flex items-center gap-2 text-sm text-suave">
          <IconeInfo tamanho={16} /> {nome} acompanha o status pelo app.
        </p>
      )}
    </article>
  )
}
