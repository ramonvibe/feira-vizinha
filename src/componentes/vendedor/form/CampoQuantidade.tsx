import { IconeMais, IconeMenos } from '../../icones'
import type { LigacaoCampo } from './Campo'

export const MAX_ESTOQUE = 9999

/**
 * BUG-03: dá para digitar direto (50 marmitas não devem custar 49 toques) ou ajustar no −/+.
 * Número grande, botões de 56 px: dedo e vista cansada.
 */
export function CampoQuantidade({ valor, aoMudar, ligacao, unidade }: { valor: number; aoMudar: (n: number) => void; ligacao: LigacaoCampo; unidade: string }) {
  const limitar = (n: number) => Math.max(0, Math.min(MAX_ESTOQUE, n))
  return (
    <div className="flex items-center gap-3">
      <button type="button" className="btn btn-linha size-14 shrink-0 p-0" aria-label="Tirar um" disabled={valor <= 0} onClick={() => aoMudar(limitar(valor - 1))}>
        <IconeMenos tamanho={24} />
      </button>
      <div className="relative min-w-0 flex-1">
        <input
          {...ligacao}
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete="off"
          className="campo tabular h-16 pb-3 text-center text-[2rem] font-black tracking-[-.04em]"
          value={String(valor)}
          onFocus={(e) => e.target.select()}
          onChange={(e) => aoMudar(limitar(Number(e.target.value.replace(/\D/g, '').slice(0, 4)) || 0))}
        />
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-1.5 truncate px-2 text-center text-xs font-bold text-suave">{unidade}</span>
      </div>
      <button type="button" className="btn btn-linha size-14 shrink-0 p-0" aria-label="Mais um" disabled={valor >= MAX_ESTOQUE} onClick={() => aoMudar(limitar(valor + 1))}>
        <IconeMais tamanho={24} />
      </button>
    </div>
  )
}
