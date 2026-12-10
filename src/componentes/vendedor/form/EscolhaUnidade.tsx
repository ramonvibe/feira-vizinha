import { ErroCampo } from './Campo'
import { OUTRA, ROTULO_UNIDADE, UNIDADES } from './unidades'

interface Props {
  escolha: string // uma de UNIDADES ou OUTRA
  outra: string
  aoEscolher: (u: string) => void
  aoMudarOutra: (t: string) => void
  erroOutra?: string | null
}

export function EscolhaUnidade({ escolha, outra, aoEscolher, aoMudarOutra, erroOutra }: Props) {
  return (
    <div role="group" aria-labelledby="rotulo-unidade" className="flex flex-col">
      <span id="rotulo-unidade" className="rotulo">Vende por</span>
      <div className="flex flex-wrap gap-2">
        {[...UNIDADES, OUTRA].map((u) => (
          <button key={u} type="button" className="chip" aria-pressed={escolha === u} onClick={() => aoEscolher(u)}>
            {u === OUTRA ? 'Outra…' : ROTULO_UNIDADE[u] ?? u}
          </button>
        ))}
      </div>
      {escolha === OUTRA && (
        <div className="mt-3 flex flex-col entra">
          <label htmlFor="unidade-outra" className="rotulo">Qual?</label>
          <p id="unidade-outra-exemplo" className="-mt-1 mb-2 text-sm text-suave">Ex.: garrafa, fatia, bandeja, cento</p>
          <input
            id="unidade-outra" className="campo" maxLength={20} autoComplete="off" value={outra}
            aria-invalid={Boolean(erroOutra)} aria-describedby={`unidade-outra-exemplo${erroOutra ? ' unidade-outra-erro' : ''}`}
            onChange={(e) => aoMudarOutra(e.target.value)}
          />
          <ErroCampo id="unidade-outra-erro" erro={erroOutra} />
        </div>
      )}
    </div>
  )
}
