import { useEffect, useMemo } from 'react'
import { IconeCamera, IconeFoto } from './icones'

interface Props {
  rotulo: string
  textoBotao: string
  arquivo: File | null
  urlAtual: string | null
  aoEscolher: (arquivo: File | null) => void
  /** Abre a câmera direto no celular (e oferece a galeria como segunda opção). */
  camera?: boolean
  id: string
  /** "produto" (16:10, cabe junto do nome na primeira tela) ou "capa" (2:1, igual ao cartão da busca). */
  formato?: 'produto' | 'capa'
  ajuda?: string
  /** Texto curto sob o ícone quando ainda não há foto. */
  convite?: string
  opcional?: boolean
}

// Escolher/tirar foto com prévia grande. A compressão acontece só ao salvar (lib/foto.ts).
// A área toda é um alvo de toque (Fitts): no celular simples, tocar na foto já abre a câmera.
export default function CampoFoto({ rotulo, textoBotao, arquivo, urlAtual, aoEscolher, camera = false, id, formato = 'produto', ajuda, convite, opcional = false }: Props) {
  const previa = useMemo(() => (arquivo ? URL.createObjectURL(arquivo) : null), [arquivo])
  useEffect(() => {
    return () => {
      if (previa) URL.revokeObjectURL(previa)
    }
  }, [previa])

  const exibir = previa ?? urlAtual
  const proporcao = formato === 'capa' ? 'aspect-[2/1]' : 'aspect-[16/10]'
  const idAjuda = ajuda ? `${id}-ajuda` : undefined
  const escolher = (lista: FileList | null) => aoEscolher(lista?.[0] ?? null)

  return (
    <div className="flex flex-col">
      <span className="rotulo" id={`${id}-rotulo`}>
        {rotulo}
        {opcional && <span className="ml-1.5 font-semibold text-suave">(opcional)</span>}
      </span>
      {ajuda && <p id={idAjuda} className="-mt-1 mb-2.5 text-sm text-suave">{ajuda}</p>}

      <label
        className={`group relative block cursor-pointer overflow-hidden rounded-[1.1rem] ${proporcao} has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-3 has-[:focus-visible]:outline-[var(--foco)]`}
      >
        {exibir ? (
          <>
            <img src={exibir} alt="Prévia da foto escolhida" className="absolute inset-0 h-full w-full bg-papel-2 object-cover" />
            <span className="vidro absolute right-2.5 bottom-2.5 inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-[.9375rem] font-extrabold text-tinta">
              <IconeCamera tamanho={19} /> Trocar foto
            </span>
          </>
        ) : (
          <span className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 rounded-[1.1rem] border-2 border-dashed border-linha-forte bg-papel-2/60 px-6 text-center transition-colors group-hover:border-marca group-hover:bg-marca-suave/50">
            <span className="grid size-14 place-items-center rounded-full bg-superficie text-marca shadow-[0_10px_22px_-12px_rgb(23_32_51/45%)]">
              <IconeCamera tamanho={26} />
            </span>
            <span className="text-[1.0625rem] font-extrabold text-tinta">{textoBotao}</span>
            {convite && <span className="max-w-[17rem] text-sm leading-snug text-suave">{convite}</span>}
          </span>
        )}
        <input
          id={id}
          type="file"
          accept="image/*"
          {...(camera ? { capture: 'environment' as const } : {})}
          className="sr-only"
          aria-labelledby={`${id}-rotulo`}
          aria-describedby={idAjuda}
          onChange={(e) => escolher(e.target.files)}
        />
      </label>

      {camera && (
        // `capture` pula a galeria em muitos celulares: esta é a saída para quem já tem a foto guardada.
        <label className="btn btn-fantasma btn-sm mt-1.5 cursor-pointer self-start text-suave has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-[var(--foco)]">
          <IconeFoto tamanho={18} /> Escolher da galeria
          <input type="file" accept="image/*" className="sr-only" onChange={(e) => escolher(e.target.files)} />
        </label>
      )}
    </div>
  )
}
