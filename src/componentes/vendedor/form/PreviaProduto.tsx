import { reais } from '../../../lib/formato'
import { IconeMais } from '../../icones'
import { Foto } from '../../ui'

interface Props {
  nome: string
  preco: number | null
  unidade: string
  quantidade: number
  descricao: string
  fotoUrl: string | null
  dono: string
}

/** Mesmo texto de estoque da página da loja (escassez só real). */
function textoEstoque(q: number) {
  if (q === 0) return { texto: 'Esgotado', escasso: false }
  if (q === 1) return { texto: 'Última unidade', escasso: true }
  if (q === 2) return { texto: 'Últimas 2', escasso: true }
  return { texto: `${q} disponíveis`, escasso: false }
}

/**
 * "Como o cliente vê": o cartão do produto montando enquanto ela preenche (efeito IKEA:
 * quem vê o que construiu valoriza e termina). Cópia visual do cartão de VendedorPagina.
 */
export function PreviaProduto({ nome, preco, unidade, quantidade, descricao, fotoUrl, dono }: Props) {
  const esgotado = quantidade === 0
  const estoque = textoEstoque(quantidade)
  const titulo = nome.trim() || 'Nome do produto'
  return (
    <section aria-labelledby="titulo-previa" className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <h2 id="titulo-previa" className="sobretitulo">Como o cliente vê</h2>
        <span className="inline-flex shrink-0 items-center gap-2 text-xs font-bold text-suave">
          <span className="pulso" /> Ao vivo
        </span>
      </div>
      <article aria-label="Prévia do produto na sua loja" className="cartao flex gap-3.5 p-3">
        <div className="relative shrink-0">
          <Foto url={fotoUrl} nome={titulo} className={`size-[6.5rem] ${esgotado ? 'opacity-55 grayscale' : ''}`} />
          {esgotado && <span className="selo esgotado absolute bottom-1.5 left-1/2 -translate-x-1/2">Esgotado</span>}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h3 className={`text-[1rem] leading-snug font-extrabold tracking-[-.015em] break-words ${nome.trim() ? (esgotado ? 'text-suave' : 'text-tinta') : 'text-fraco'}`}>{titulo}</h3>
          {descricao.trim() && <p className="line-clamp-2 text-sm leading-snug text-suave">{descricao}</p>}
          <p className="tabular mt-0.5">
            <span className={`font-black ${preco === null ? 'text-fraco' : 'text-tinta'}`}>{preco === null ? 'R$ –' : reais(preco)}</span>
            <span className="text-sm text-suave"> / {unidade || 'un'}</span>
          </p>
          <div className="mt-auto flex min-h-11 items-center justify-between gap-2 pt-1">
            {esgotado ? (
              <p className="text-sm font-semibold text-suave">Volta quando {dono} repor</p>
            ) : (
              <p className={`text-[.8125rem] font-bold whitespace-nowrap ${estoque.escasso ? 'text-marca' : 'text-suave'}`}>{estoque.texto}</p>
            )}
            {!esgotado && (
              // Só o desenho do botão do cliente (aqui não faz nada): o rótulo inteiro não caberia ao lado do estoque.
              <span aria-hidden="true" className="btn btn-linha btn-icone pointer-events-none shrink-0">
                <IconeMais tamanho={20} />
              </span>
            )}
          </div>
        </div>
      </article>
    </section>
  )
}
