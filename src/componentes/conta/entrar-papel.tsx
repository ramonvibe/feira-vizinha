import { useRef, type KeyboardEvent } from 'react'
import type { Papel } from '../../lib/tipos'
import { IconeCheck, IconeLoja, IconeSacola } from '../icones'

const OPCOES: { valor: Papel; titulo: string; texto: string; Icone: typeof IconeSacola }[] = [
  { valor: 'cliente', titulo: 'Comprar', texto: 'Comida, doces e consertos de quem mora perto.', Icone: IconeSacola },
  { valor: 'vendedor', titulo: 'Vender', texto: 'Mostrar o que você faz para o bairro.', Icone: IconeLoja },
]

/** "Eu quero…" comprar ou vender: dois cartões grandes, um radiogroup de verdade (setas trocam a escolha). */
export function EscolherPapel({ valor, aoMudar }: { valor: Papel; aoMudar: (p: Papel) => void }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([])

  function teclas(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    const passo = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
    if (!passo) return
    e.preventDefault()
    const j = (i + passo + OPCOES.length) % OPCOES.length
    aoMudar(OPCOES[j].valor)
    refs.current[j]?.focus()
  }

  return (
    <div>
      <p id="rotulo-papel" className="rotulo">Eu quero…</p>
      <div role="radiogroup" aria-labelledby="rotulo-papel" className="grid grid-cols-2 gap-3">
        {OPCOES.map(({ valor: v, titulo, texto, Icone }, i) => {
          const marcado = valor === v
          return (
            <button
              key={v}
              ref={(el) => { refs.current[i] = el }}
              type="button"
              role="radio"
              aria-checked={marcado}
              tabIndex={marcado ? 0 : -1}
              onClick={() => aoMudar(v)}
              onKeyDown={(e) => teclas(e, i)}
              className={`relative flex min-h-36 flex-col items-start gap-2 rounded-[1.25rem] p-4 text-left transition-[box-shadow,background-color] duration-200 ${
                marcado ? 'bg-marca-suave shadow-[inset_0_0_0_2px_var(--color-marca)]' : 'bg-superficie shadow-[inset_0_0_0_1.5px_var(--color-linha-forte)]'
              }`}
            >
              <span className={`grid h-11 w-11 place-items-center rounded-full ${marcado ? 'bg-marca text-white' : 'bg-papel-2 text-tinta'}`}>
                <Icone tamanho={22} />
              </span>
              <span className={`text-lg font-black tracking-[-.03em] ${marcado ? 'text-marca-escuro' : 'text-tinta'}`}>{titulo}</span>
              <span className="text-sm leading-snug text-suave">{texto}</span>
              <span
                aria-hidden="true"
                className={`absolute top-3 right-3 grid h-6 w-6 place-items-center rounded-full transition-opacity ${marcado ? 'bg-marca text-white opacity-100' : 'opacity-0'}`}
              >
                <IconeCheck tamanho={14} />
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
