import { Link } from 'react-router-dom'
import type { VendedorBusca } from '../../lib/tipos'
import { IconePino } from '../icones'
import { Foto, Nota } from '../ui'

/** Loja na lista "Perto de você": foto, quem faz, nota e o que tem hoje. Só bairro e distância (RNF01). */
export function CartaoVendedor({ v }: { v: VendedorBusca }) {
  const destaques = v.destaques.slice(0, 2)
  return (
    <Link to={`/vendedor/${v.id}`} data-testid="cartao-vendedor" className="cartao cartao-toque flex flex-col gap-1 p-2">
      <div className="relative">
        <Foto url={v.foto_url} nome={v.nome_loja} className="aspect-[16/7] w-full" />
        <span className="vidro absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 rounded-full py-1.5 pr-3 pl-2 text-sm font-extrabold text-tinta">
          <IconePino tamanho={15} />
          <span data-testid="distancia" className="tabular">{v.distancia}</span>
        </span>
      </div>
      <div className="flex flex-col gap-1.5 px-2 pt-2 pb-1.5">
        <h3 className="titulo-cartao">{v.nome_loja}</h3>
        <p className="text-sm text-suave">
          {v.dono} · {v.categoria} · {v.bairro}
        </p>
        <Nota nota={v.nota} quantidade={v.avaliacoes} />
        {v.disponiveis === 0 ? (
          <p className="text-sm font-semibold text-suave">Tudo esgotado por hoje</p>
        ) : (
          <ul aria-label="Tem hoje" className="mt-1 flex gap-1.5 overflow-hidden">
            {destaques.map((d) => (
              <li key={d} className="min-w-0 truncate rounded-full bg-papel-2 px-2.5 py-1 text-[.8125rem] font-semibold text-tinta">{d}</li>
            ))}
            {v.disponiveis > destaques.length && (
              <li className="shrink-0 rounded-full px-1 py-1 text-[.8125rem] font-semibold text-suave">
                +{v.disponiveis - destaques.length}<span className="sr-only"> outros</span>
              </li>
            )}
          </ul>
        )}
      </div>
    </Link>
  )
}

export function EsqueletoCartaoVendedor() {
  return (
    <div className="cartao flex flex-col gap-3 p-2" aria-hidden="true">
      <div className="esqueleto aspect-[16/7] w-full rounded-[1.1rem]" />
      <div className="flex flex-col gap-2 px-2 pb-2">
        <div className="esqueleto h-5 w-3/5" />
        <div className="esqueleto h-4 w-4/5" />
        <div className="esqueleto h-4 w-2/5" />
      </div>
    </div>
  )
}
