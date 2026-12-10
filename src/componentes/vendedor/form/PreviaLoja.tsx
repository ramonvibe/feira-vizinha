import { IconePino } from '../../icones'
import { Foto, Nota } from '../../ui'

interface Props {
  nome: string
  dono: string
  categoria: string | null
  bairro: string
  fotoUrl: string | null
  nota: number | null
  avaliacoes: number
  destaques: string[]
  disponiveis: number
}

/** "Como sua loja aparece na busca": mesmo desenho do CartaoVendedor da vitrine, sem ser link. */
export function PreviaLoja({ nome, dono, categoria, bairro, fotoUrl, nota, avaliacoes, destaques, disponiveis }: Props) {
  const titulo = nome.trim() || 'Nome da sua loja'
  const mostrar = destaques.slice(0, 2)
  const linha = [dono, categoria ?? 'Categoria', bairro || 'Seu bairro'].join(' · ')
  return (
    <section aria-labelledby="titulo-previa-loja" className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <h2 id="titulo-previa-loja" className="sobretitulo">Como sua loja aparece na busca</h2>
        <span className="inline-flex shrink-0 items-center gap-2 text-xs font-bold text-suave">
          <span className="pulso" /> Ao vivo
        </span>
      </div>
      <article aria-label="Prévia da sua loja na busca" className="cartao flex flex-col gap-1 p-2">
        <div className="relative">
          <Foto url={fotoUrl} nome={titulo} className="aspect-[2/1] w-full" />
          <span className="vidro absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 rounded-full py-1.5 pr-3 pl-2 text-sm font-extrabold text-tinta">
            <IconePino tamanho={15} />
            <span className="tabular">~0,5 km</span>
          </span>
        </div>
        <div className="flex flex-col gap-1.5 px-2 pt-2 pb-1.5">
          <h3 className={`titulo-cartao break-words ${nome.trim() ? '' : 'text-fraco'}`}>{titulo}</h3>
          <p className="text-sm text-suave">{linha}</p>
          <Nota nota={nota} quantidade={avaliacoes} />
          {mostrar.length === 0 ? (
            <p className="mt-1 text-sm font-semibold text-suave">Seus produtos aparecem aqui</p>
          ) : (
            <ul aria-label="Tem hoje" className="mt-1 flex flex-wrap gap-1.5">
              {mostrar.map((d) => (
                <li key={d} className="max-w-full truncate rounded-full bg-papel-2 px-2.5 py-1 text-[.8125rem] font-semibold text-tinta">{d}</li>
              ))}
              {disponiveis > mostrar.length && <li className="rounded-full px-1 py-1 text-[.8125rem] font-semibold text-suave">+{disponiveis - mostrar.length}</li>}
            </ul>
          )}
        </div>
      </article>
      <p className="text-sm leading-relaxed text-suave">
        A distância é de exemplo: cada vizinho vê quanto falta até a casa dele. Seu endereço nunca aparece.
      </p>
    </section>
  )
}
