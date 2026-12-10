import { useState } from 'react'
import { Link } from 'react-router-dom'
import { alternarFavorito, listarFavoritos } from '../dados/api'
import { useDados } from '../lib/dados'
import { useLocal } from '../lib/local'
import type { VendedorBusca } from '../lib/tipos'
import { CabecalhoTela, ErroCarga, Esqueleto, Foto, Nota, useToast } from '../componentes/ui'
import { IconeAvancar, IconeCoracao, IconePino } from '../componentes/icones'

export default function Favoritos() {
  const { local } = useLocal()
  const toast = useToast()
  const carga = useDados(() => listarFavoritos(local), [local?.lat, local?.lng])
  // Some na hora ao desfavoritar (a lista do banco chega logo depois).
  const [escondidos, setEscondidos] = useState<string[]>([])

  if (carga.carregando) return <section className="flex flex-col gap-6"><CabecalhoTela titulo="Favoritos" /><Esqueleto linhas={2} altura="h-32" /></section>
  if (carga.erro || !carga.dados) return <section className="flex flex-col gap-6"><CabecalhoTela titulo="Favoritos" /><ErroCarga texto={carga.erro ?? 'Não deu para carregar.'} aoTentar={carga.recarregar} /></section>

  const lista = carga.dados.filter((v) => !escondidos.includes(v.id))

  function tirar(v: VendedorBusca) {
    setEscondidos((e) => [...e, v.id])
    try {
      alternarFavorito(v.id)
    } catch {
      setEscondidos((e) => e.filter((x) => x !== v.id))
      toast({ tipo: 'erro', texto: 'Não deu para tirar agora. Tente de novo.' })
      return
    }
    toast({
      tipo: 'info',
      texto: `${v.nome_loja} saiu dos favoritos.`,
      acao: {
        rotulo: 'Desfazer',
        fazer: () => {
          alternarFavorito(v.id)
          setEscondidos((e) => e.filter((x) => x !== v.id))
        },
      },
    })
  }

  return (
    <section className="flex flex-col gap-5 entra">
      <CabecalhoTela
        titulo="Favoritos"
        sobretitulo={lista.length ? `${lista.length} ${lista.length === 1 ? 'loja guardada' : 'lojas guardadas'}` : undefined}
      />

      {lista.length === 0 ? (
        <div className="cartao flex flex-col items-start gap-4 p-6">
          <span className="grid size-12 place-items-center rounded-full bg-marca-suave text-marca">
            <IconeCoracao tamanho={24} />
          </span>
          <div className="flex flex-col gap-2">
            <p className="titulo-cartao">Guarde as lojas de que você gosta</p>
            <p className="apoio">
              Toque no coração na página da loja. Ela fica aqui, a um toque, para pedir a marmita de sempre sem precisar procurar.
            </p>
          </div>
          <Link to="/" className="btn btn-linha btn-sm">Ver lojas perto <IconeAvancar tamanho={18} /></Link>
        </div>
      ) : (
        <>
          {!local && (
            <p className="flex items-center gap-2 text-sm font-semibold text-suave">
              <IconePino tamanho={18} /> Escolha seu bairro no início para ver a distância de cada loja.
            </p>
          )}
          <ul className="flex flex-col gap-3 entra-lista">
            {lista.map((v) => (
              <li key={v.id}>
                <CartaoFavorito loja={v} aoTirar={() => tirar(v)} />
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}

function CartaoFavorito({ loja: v, aoTirar }: { loja: VendedorBusca; aoTirar: () => void }) {
  return (
    <article className="cartao cartao-toque relative overflow-hidden">
      <Link to={`/vendedor/${v.id}`} className="flex gap-4 p-3 pr-14">
        <Foto url={v.foto_url} nome={v.nome_loja} alt={`Foto de ${v.nome_loja}`} className="size-24 shrink-0" />
        <div className="flex min-w-0 flex-1 flex-col gap-1.5 py-1">
          <p className="titulo-cartao leading-tight">{v.nome_loja}</p>
          <p className="text-sm text-suave">
            {v.dono} · {v.categoria}
          </p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <Nota nota={v.nota} quantidade={v.avaliacoes} compacta />
            <span className="tabular inline-flex items-center gap-1 text-sm font-bold text-tinta">
              <span className="text-suave"><IconePino tamanho={15} /></span>
              {v.distancia}
            </span>
          </div>
          {v.disponiveis > 0 ? (
            <p className="line-clamp-1 text-sm text-suave">
              <span className="font-bold text-bom">Hoje:</span> {v.destaques.join(' · ')}
            </p>
          ) : (
            <p className="text-sm font-semibold text-fraco">Sem produtos hoje</p>
          )}
        </div>
      </Link>
      <button
        type="button"
        onClick={aoTirar}
        aria-label={`Tirar ${v.nome_loja} dos favoritos`}
        className="btn btn-icone absolute top-2 right-2 text-marca hover:bg-marca-suave"
      >
        <IconeCoracao tamanho={22} cheio />
      </button>
    </article>
  )
}
