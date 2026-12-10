import { useState } from 'react'
import { reais } from '../../lib/formato'
import type { ResumoVendas } from '../../lib/tipos'
import { reaisInteiro } from './util'

const ALTURA = 112 // px da área das barras

/**
 * Vendas dos últimos 7 dias em colunas. Hoje na cor da marca, os outros dias em neutro.
 * Toque numa coluna para ver o valor dela (o de hoje já vem aberto). Tabela escondida para leitor de tela.
 */
export default function GraficoSemana({ dias }: { dias: ResumoVendas['dias'] }) {
  const [sel, setSel] = useState(dias.length - 1)
  const max = Math.max(...dias.map((d) => d.total), 1)
  const atual = dias[sel]
  const nomeDia = (i: number) => (i === dias.length - 1 ? 'Hoje' : dias[i].rotulo.charAt(0).toUpperCase() + dias[i].rotulo.slice(1))

  return (
    <figure className="flex flex-col gap-3">
      <div>
        {/* linha de base: uma só, fina, sem grade (os valores aparecem ao tocar) */}
        <div className="flex items-end gap-1" style={{ height: ALTURA + 26 }} role="group" aria-label="Vendas por dia, toque para ver o valor">
          {dias.map((d, i) => {
            const h = d.total > 0 ? Math.max(4, Math.round((d.total / max) * ALTURA)) : 2
            const hoje = i === dias.length - 1
            const ativo = i === sel
            return (
              <button
                key={d.dia}
                type="button"
                aria-pressed={ativo}
                aria-label={`${nomeDia(i)}: ${reais(d.total)}, ${d.pedidos} ${d.pedidos === 1 ? 'pedido' : 'pedidos'}`}
                onClick={() => setSel(i)}
                className="group relative flex h-full min-w-0 flex-1 flex-col items-center justify-end rounded-xl focus-visible:outline-offset-1"
              >
                <span className={`tabular mb-1.5 text-xs font-black tracking-[-.02em] whitespace-nowrap text-tinta transition-opacity ${ativo ? 'opacity-100' : 'opacity-0'}`}>
                  {reaisInteiro(d.total)}
                </span>
                <span
                  className={`block w-full max-w-6 rounded-t-[4px] transition-[background-color,height] duration-300 ${
                    hoje ? 'bg-marca' : ativo ? 'bg-suave' : 'bg-papel-3 group-hover:bg-fraco/50'
                  }`}
                  style={{ height: h }}
                />
              </button>
            )
          })}
        </div>
        <div className="h-px bg-linha-forte" />
        <div className="mt-2 flex gap-1">
          {dias.map((d, i) => (
            <span key={d.dia} aria-hidden="true" className={`flex-1 text-center text-xs ${i === dias.length - 1 ? 'font-black text-tinta' : i === sel ? 'font-bold text-tinta' : 'font-semibold text-fraco'}`}>
              {nomeDia(i)}
            </span>
          ))}
        </div>
      </div>
      <figcaption className="flex items-baseline justify-between gap-3 rounded-2xl bg-papel px-3.5 py-2.5 text-sm" aria-live="polite">
        <span className="font-bold text-tinta">{sel === dias.length - 1 ? 'Hoje' : nomeDia(sel)}</span>
        <span className="tabular text-suave">
          <strong className="font-black text-tinta">{reais(atual.total)}</strong> · {atual.pedidos} {atual.pedidos === 1 ? 'pedido' : 'pedidos'}
        </span>
      </figcaption>
      <table className="sr-only">
        <caption>Vendas dos últimos 7 dias</caption>
        <thead><tr><th>Dia</th><th>Vendido</th><th>Pedidos</th></tr></thead>
        <tbody>
          {dias.map((d, i) => (
            <tr key={d.dia}><td>{nomeDia(i)}</td><td>{reais(d.total)}</td><td>{d.pedidos}</td></tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}
