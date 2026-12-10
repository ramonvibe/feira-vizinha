import type { ReactNode } from 'react'
import { IconeAlerta } from '../../icones'

/** Atributos que ligam o campo ao rótulo, ao exemplo e ao erro (leitor de tela lê tudo junto). */
export interface LigacaoCampo {
  id: string
  'aria-invalid': boolean
  'aria-describedby': string | undefined
}

interface Props {
  id: string
  rotulo: ReactNode
  /** Formato antes do erro: "Ex.: Bolo de pote de chocolate". Fica entre o rótulo e o campo. */
  exemplo?: ReactNode
  /** Dica depois do campo. */
  ajuda?: ReactNode
  erro?: string | null
  opcional?: boolean
  children: (ligacao: LigacaoCampo) => ReactNode
}

/** Rótulo sempre visível + exemplo + campo + erro que diz como corrigir, logo abaixo do campo. */
export function Campo({ id, rotulo, exemplo, ajuda, erro, opcional = false, children }: Props) {
  const descricao = [exemplo && `${id}-exemplo`, erro && `${id}-erro`, ajuda && `${id}-ajuda`].filter(Boolean).join(' ') || undefined
  return (
    <div className="flex flex-col">
      <label htmlFor={id} className="rotulo">
        {rotulo}
        {opcional && <span className="ml-1.5 font-semibold text-suave">(opcional)</span>}
      </label>
      {exemplo && <p id={`${id}-exemplo`} className="-mt-1 mb-2 text-sm text-suave">{exemplo}</p>}
      {children({ id, 'aria-invalid': Boolean(erro), 'aria-describedby': descricao })}
      <ErroCampo id={`${id}-erro`} erro={erro} />
      {ajuda && <p id={`${id}-ajuda`} className="ajuda">{ajuda}</p>}
    </div>
  )
}

export function ErroCampo({ id, erro }: { id: string; erro?: string | null }) {
  if (!erro) return null
  return (
    <p id={id} className="mt-2 flex items-start gap-1.5 text-[.9375rem] leading-snug font-bold text-ruim">
      <span className="mt-px"><IconeAlerta tamanho={18} /></span>
      {erro}
    </p>
  )
}

/** Título de grupo do formulário (sem caixa em volta: os grupos já ficam dentro de um cartão). */
export function TituloGrupo({ titulo, texto }: { titulo: string; texto?: string }) {
  return (
    <div className="flex flex-col gap-1">
      <h2 className="titulo-cartao">{titulo}</h2>
      {texto && <p className="text-[.9375rem] leading-relaxed text-suave">{texto}</p>}
    </div>
  )
}

/** Classes para o formulário: o campo focado nunca fica escondido atrás do Topo nem da BarraSalvar. */
export const ROLAGEM_SEGURA = '[&_input]:scroll-mt-24 [&_input]:scroll-mb-40 [&_textarea]:scroll-mt-24 [&_textarea]:scroll-mb-40 [&_select]:scroll-mt-24 [&_select]:scroll-mb-40'

/** Faixa do botão principal colada acima das abas, na zona do polegar, durante toda a rolagem. */
export function BarraSalvar({ children }: { children: ReactNode }) {
  return (
    <div className="sticky bottom-[calc(4.375rem+env(safe-area-inset-bottom))] z-20 -mx-4 flex flex-col gap-2 bg-linear-to-t from-papel from-70% to-papel/0 px-4 pt-5 pb-3">
      {children}
    </div>
  )
}
