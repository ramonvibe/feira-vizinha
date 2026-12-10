// "Vou retirar" (padrão recomendado) ou "Quero que entregue": cartões radio grandes.
import type { ReactNode } from 'react'
import type { Retirada } from '../../lib/tipos'
import { IconeLoja, IconeMoto } from '../icones'

function Opcao({ valor, atual, aoEscolher, titulo, texto, icone, selo }: {
  valor: Retirada
  atual: Retirada
  aoEscolher: (r: Retirada) => void
  titulo: string
  texto: string
  icone: ReactNode
  selo?: string
}) {
  const id = `retirada-${valor}`
  return (
    <label
      htmlFor={id}
      className="group cartao flex cursor-pointer items-start gap-3.5 p-4 transition-[background-color,outline-color] duration-200 has-[:checked]:bg-marca-suave/45 has-[:checked]:outline-2 has-[:checked]:outline-marca has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-[#1d4ed8] has-[:focus-visible]:ring-offset-2 has-[:focus-visible]:ring-offset-papel"
    >
      <input id={id} type="radio" name="retirada" value={valor} checked={atual === valor} onChange={() => aoEscolher(valor)} aria-describedby={`${id}-texto`} className="sr-only" />
      <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-papel-2 text-tinta transition-colors group-has-[:checked]:bg-marca group-has-[:checked]:text-white">
        {icone}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1.5">
        <span className="titulo-cartao">{titulo}</span>
        {selo && <span className="selo selo-marca self-start whitespace-normal text-[.75rem] normal-case tracking-normal">{selo}</span>}
        <span id={`${id}-texto`} className="text-[.9375rem] leading-normal text-suave">{texto}</span>
      </span>
      {/* bolinha do radio: o sinal não é só cor (o miolo aparece) */}
      <span aria-hidden="true" className="mt-1 grid size-6 shrink-0 place-items-center rounded-full bg-superficie shadow-[inset_0_0_0_2px_var(--color-linha-forte)] group-has-[:checked]:shadow-[inset_0_0_0_2px_var(--color-marca)]">
        <span className="size-3 scale-0 rounded-full bg-marca transition-transform duration-200 group-has-[:checked]:scale-100" />
      </span>
    </label>
  )
}

export function EscolhaRetirada({ valor, aoMudar, dono, bairro, horario }: {
  valor: Retirada
  aoMudar: (r: Retirada) => void
  dono: string
  bairro: string | null
  horario: string | null
}) {
  const onde = bairro ? ` em ${bairro}` : ''
  const quando = horario ? ` ${horario}.` : ''
  return (
    <div className="flex flex-col gap-3">
      <h2 id="titulo-retirada" className="titulo-secao">Como você recebe?</h2>
      <div role="radiogroup" aria-labelledby="titulo-retirada" className="flex flex-col gap-3">
        <Opcao
          valor="retirar"
          atual={valor}
          aoEscolher={aoMudar}
          titulo="Vou retirar"
          selo="Recomendado · mais rápido, sem custo"
          texto={`Você busca com ${dono}${onde}.${quando}`}
          icone={<IconeLoja tamanho={22} />}
        />
        <Opcao
          valor="entregar"
          atual={valor}
          aoEscolher={aoMudar}
          titulo="Quero que entregue"
          texto="Vocês combinam a entrega pelo WhatsApp, inclusive se tem custo."
          icone={<IconeMoto tamanho={22} />}
        />
      </div>
    </div>
  )
}
