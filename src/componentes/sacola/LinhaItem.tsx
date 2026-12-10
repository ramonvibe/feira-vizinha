// Uma linha da sacola: foto, nome, preço, quantidade e subtotal. Avisa quando o estoque mudou.
import { reais } from '../../lib/formato'
import type { ItemSacola } from '../../lib/sacola'
import { Aviso, Foto, Quantidade } from '../ui'

/** Como o item está diante do estoque atual da loja. */
export type Situacao = { tipo: 'ok' } | { tipo: 'saiu' } | { tipo: 'esgotado' } | { tipo: 'pouco'; restam: number }

export function LinhaItem({ item, preco, maximo, situacao, aoMudar }: {
  item: ItemSacola
  preco: number // preço atual da loja (o que vale no pedido)
  maximo: number
  situacao: Situacao
  aoMudar: (n: number) => void
}) {
  const subtotal = (Math.round(preco * 100) * item.quantidade) / 100
  return (
    <li id={`item-${item.produto_id}`} tabIndex={-1} className="flex gap-3 py-4 outline-none first:pt-0 last:pb-0">
      <Foto url={item.foto_url} nome={item.nome} className="size-[4.5rem] shrink-0" />
      <div className="flex min-w-0 flex-1 flex-col gap-2.5">
        <div>
          <p className="font-bold leading-snug text-tinta">{item.nome}</p>
          <p className="tabular text-sm text-suave">{reais(preco)} cada</p>
        </div>

        {situacao.tipo !== 'ok' && (
          <Aviso tipo="alerta">
            <p className="text-sm">
              {situacao.tipo === 'pouco'
                ? `Só restam ${situacao.restam}. Diminua para continuar.`
                : situacao.tipo === 'esgotado'
                  ? 'Esgotou depois que você escolheu. Tire da sacola para continuar.'
                  : 'Saiu da loja. Tire da sacola para continuar.'}
            </p>
            <button type="button" className="btn btn-linha btn-sm mt-2" onClick={() => aoMudar(situacao.tipo === 'pouco' ? situacao.restam : 0)}>
              {situacao.tipo === 'pouco' ? `Deixar ${situacao.restam}` : 'Tirar da sacola'}
            </button>
          </Aviso>
        )}

        <div className="flex items-center justify-between gap-2">
          <Quantidade valor={item.quantidade} min={0} max={maximo} aoMudar={aoMudar} rotulo={item.nome} />
          <p className="tabular text-lg font-black tracking-[-.02em] text-tinta">
            <span className="sr-only">Subtotal: </span>
            {reais(subtotal)}
          </p>
        </div>
      </div>
    </li>
  )
}
