import { iniciais } from '../lib/formato'

interface Props {
  nome: string
  url: string | null
  tamanho?: number // px
}

// Foto da loja ou, sem foto, as iniciais em círculo marinho.
export default function Avatar({ nome, url, tamanho = 64 }: Props) {
  if (url) {
    return (
      <img
        src={url}
        alt={`Foto de ${nome}`}
        width={tamanho}
        height={tamanho}
        loading="lazy"
        className="shrink-0 rounded-full object-cover"
        style={{ width: tamanho, height: tamanho }}
      />
    )
  }
  return (
    <div
      aria-hidden="true"
      className="flex shrink-0 items-center justify-center rounded-full bg-marinho font-bold text-white"
      style={{ width: tamanho, height: tamanho, fontSize: tamanho * 0.36 }}
    >
      {iniciais(nome)}
    </div>
  )
}
