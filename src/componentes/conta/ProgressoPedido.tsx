import { FLUXO_STATUS, ROTULO_STATUS, type StatusPedido } from '../../lib/tipos'

/** Mini barra dos 4 passos (Recebido → Entregue) para o cartão de pedido. Texto junto, nunca só a cor. */
export function ProgressoPedido({ status }: { status: StatusPedido }) {
  const atual = FLUXO_STATUS.indexOf(status)
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex gap-1" aria-hidden="true">
        {FLUXO_STATUS.map((s, i) => (
          <span key={s} className={`h-1.5 flex-1 rounded-full ${i < atual ? 'bg-marca' : i === atual ? 'bg-marca-claro' : 'bg-papel-3'}`} />
        ))}
      </div>
      <p className="tabular text-xs font-bold text-suave">
        Passo {atual + 1} de {FLUXO_STATUS.length}
        <span className="sr-only">: {ROTULO_STATUS[status]}</span>
      </p>
    </div>
  )
}
