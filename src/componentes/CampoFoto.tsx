import { useEffect, useMemo } from 'react'
import { IconeCamera } from './icones'

interface Props {
  rotulo: string
  textoBotao: string
  arquivo: File | null
  urlAtual: string | null
  aoEscolher: (arquivo: File | null) => void
  camera?: boolean
  id: string
}

// Escolher/tirar foto com prévia. A compressão e o envio acontecem só ao salvar (lib/foto.ts).
export default function CampoFoto({ rotulo, textoBotao, arquivo, urlAtual, aoEscolher, camera = false, id }: Props) {
  const previa = useMemo(() => (arquivo ? URL.createObjectURL(arquivo) : null), [arquivo])
  useEffect(() => {
    return () => {
      if (previa) URL.revokeObjectURL(previa)
    }
  }, [previa])

  const exibir = previa ?? urlAtual
  return (
    <div>
      <span className="rotulo" id={`${id}-rotulo`}>
        {rotulo}
      </span>
      {exibir && (
        <img
          src={exibir}
          alt="Prévia da foto escolhida"
          width={160}
          height={160}
          className="mb-3 h-40 w-40 rounded-2xl object-cover"
        />
      )}
      <label className="btn btn-vidro w-full cursor-pointer has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-3 has-[:focus-visible]:outline-marinho">
        <IconeCamera />
        {exibir ? 'Trocar foto' : textoBotao}
        <input
          id={id}
          type="file"
          accept="image/*"
          {...(camera ? { capture: 'environment' as const } : {})}
          className="sr-only"
          aria-labelledby={`${id}-rotulo`}
          onChange={(e) => aoEscolher(e.target.files?.[0] ?? null)}
        />
      </label>
    </div>
  )
}
