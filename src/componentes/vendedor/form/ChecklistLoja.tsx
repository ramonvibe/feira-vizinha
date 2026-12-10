import type { ReactNode } from 'react'
import { IconeCheck } from '../../icones'

type Estado = 'feito' | 'agora' | 'depois'
const PALAVRA: Record<Estado, string> = { feito: 'Feito', agora: 'Agora', depois: 'Em seguida' }

/**
 * Checklist de abertura da loja. Começa com um passo já feito (progresso não zerado: a conta existe),
 * e o progresso é real, nunca inventado.
 */
export function ChecklistLoja({ lojaFeita, acao }: { lojaFeita: boolean; acao?: ReactNode }) {
  const passos: { titulo: string; texto: string; estado: Estado }[] = [
    { titulo: 'Conta criada', texto: 'Você já entrou no app.', estado: 'feito' },
    { titulo: 'Sua loja', texto: 'Nome, bairro e WhatsApp.', estado: lojaFeita ? 'feito' : 'agora' },
    { titulo: 'Primeiro produto', texto: 'Com foto, preço e quantidade.', estado: lojaFeita ? 'agora' : 'depois' },
  ]
  const feitos = passos.filter((p) => p.estado === 'feito').length
  return (
    <div className="cartao flex flex-col gap-4 p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="titulo-cartao">Abrir sua loja</h2>
        <p className="tabular text-sm font-bold text-suave">{feitos} de {passos.length} feito{feitos === 1 ? '' : 's'}</p>
      </div>
      <div className="flex gap-1.5" aria-hidden="true">
        {passos.map((p) => (
          <span key={p.titulo} className={`h-1.5 flex-1 rounded-full ${p.estado === 'feito' ? 'bg-marca' : p.estado === 'agora' ? 'bg-marca/35' : 'bg-papel-3'}`} />
        ))}
      </div>
      <ol className="flex flex-col gap-3">
        {passos.map((p, i) => (
          <li key={p.titulo} className="flex items-center gap-3" aria-current={p.estado === 'agora' ? 'step' : undefined}>
            <span
              className={`grid size-9 shrink-0 place-items-center rounded-full text-sm font-black ${
                p.estado === 'feito' ? 'bg-marca text-white' : p.estado === 'agora' ? 'bg-marca-suave text-marca-escuro ring-2 ring-marca' : 'bg-papel-2 text-suave'
              }`}
            >
              {p.estado === 'feito' ? <IconeCheck tamanho={18} /> : i + 1}
            </span>
            <div className="min-w-0 flex-1">
              <p className={`font-extrabold leading-tight ${p.estado === 'depois' ? 'text-suave' : 'text-tinta'}`}>{p.titulo}</p>
              <p className="text-sm text-suave">{p.texto}</p>
            </div>
            <span className={`selo ${p.estado === 'feito' ? 'status-entregue' : p.estado === 'agora' ? 'selo-marca' : ''}`}>{PALAVRA[p.estado]}</span>
          </li>
        ))}
      </ol>
      {acao}
    </div>
  )
}
