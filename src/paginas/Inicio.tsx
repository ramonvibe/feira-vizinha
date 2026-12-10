import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { produtosEmAlta, type Local } from '../dados/api'
import { ler } from '../dados/banco'
import { useAoVivo, useDados } from '../lib/dados'
import { definirRaio, useLocal } from '../lib/local'
import { rotaInicial, useSessao } from '../lib/sessao'
import { plural, reais, saudacao } from '../lib/formato'
import { CATEGORIAS, type Categoria } from '../lib/tipos'
import { CartaoVendedor, EsqueletoCartaoVendedor } from '../componentes/cliente/CartaoVendedor'
import { EscolherLocal } from '../componentes/cliente/EscolherLocal'
import { useBuscaVendedores } from '../componentes/cliente/useBusca'
import { IconeEscudo, IconeLupa, IconePino, IconeX } from '../componentes/icones'
import { ErroCarga, Esqueleto, Foto, Vazio } from '../componentes/ui'

const RAIOS = [1, 2, 5] as const

export default function Inicio() {
  const { carregando, perfil, temLoja } = useSessao()
  const { local } = useLocal()

  if (carregando) return <Esqueleto />
  if (perfil?.papel === 'vendedor') return <Navigate to={rotaInicial(perfil, temLoja)} replace />

  const nome = perfil ? perfil.nome.split(' ')[0] : 'visitante'
  return local ? <Vitrine local={local} nome={nome} /> : <PrimeiraVisita nome={nome} />
}

/** Sem local, a tela só pede o local e diz o que é o app. */
function PrimeiraVisita({ nome }: { nome: string }) {
  return (
    <section className="flex flex-col gap-6 entra">
      <header className="flex flex-col gap-3 pt-2">
        <p className="font-bold text-suave">{saudacao()}, {nome}</p>
        <h1 className="titulo-tela">Compre de quem faz, aqui no bairro</h1>
        <p className="apoio">Marmita, horta, doces e consertos feitos por vizinhos. Você pede pelo app e combina pagamento e entrega pelo WhatsApp.</p>
      </header>
      <div className="cartao flex flex-col gap-5 p-5">
        <div className="flex flex-col gap-1">
          <h2 className="titulo-secao">Onde você está?</h2>
          <p className="text-[.9375rem] leading-relaxed text-suave">Para mostrar quem vende perto. Ninguém vê o seu endereço.</p>
        </div>
        <EscolherLocal destaque />
      </div>
    </section>
  )
}

function Vitrine({ local, nome }: { local: Local; nome: string }) {
  const { raio } = useLocal()
  const [categoria, setCategoria] = useState<Categoria | null>(null)
  const [texto, setTexto] = useState('')
  const [termo, setTermo] = useState('')
  const [trocando, setTrocando] = useState(false)

  // Espera 300 ms sem digitar antes de buscar.
  useEffect(() => {
    const t = setTimeout(() => setTermo(texto.trim()), 300)
    return () => clearTimeout(t)
  }, [texto])

  const busca = useBuscaVendedores({ local, raioKm: raio, categoria, termo: termo || null })
  const emAlta = useDados(() => produtosEmAlta(local, raio), [local.lat, local.lng, raio])
  const vitrine = (emAlta.dados ?? []).filter((p) => !categoria || p.categoria === categoria)

  function limparBusca() {
    setTexto('')
    setTermo('')
  }

  return (
    <section className="flex flex-col gap-7 entra">
      <header className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <p className="font-bold text-suave">{saudacao()}, {nome}</p>
          <button
            type="button"
            onClick={() => setTrocando((t) => !t)}
            aria-expanded={trocando}
            aria-controls="trocar-local"
            className="-mr-2 inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-bold text-tinta hover:bg-papel-2"
          >
            <span className="text-marca"><IconePino tamanho={17} /></span>
            <span className="max-w-[9.5rem] truncate">{local.bairro}</span>
            <span className="text-marca">{trocando ? 'Fechar' : 'Trocar'}</span>
          </button>
        </div>
        <h1 className="titulo-tela">O que tem de bom em {local.bairro} hoje?</h1>
      </header>

      {trocando && (
        <div id="trocar-local" className="cartao flex flex-col gap-4 p-5 entra">
          <div className="flex flex-col gap-1">
            <h2 className="titulo-cartao">Trocar o local</h2>
            <p className="text-sm text-suave">
              Agora: {local.bairro}
              {local.origem === 'gps' ? ', pela sua localização' : ''}.
            </p>
          </div>
          <EscolherLocal destaque={false} aoEscolher={() => setTrocando(false)} />
        </div>
      )}

      <div className="flex flex-col gap-4">
        <div>
          <label htmlFor="busca" className="rotulo">Buscar produto ou loja</label>
          <div className="relative">
            <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-suave"><IconeLupa tamanho={22} /></span>
            <input
              id="busca"
              data-testid="busca"
              type="search"
              enterKeyHint="search"
              autoComplete="off"
              placeholder="Marmita, bolo, conserto…"
              className="campo min-h-[3.75rem] rounded-[1.25rem] pr-12 pl-12 text-lg [&::-webkit-search-cancel-button]:hidden"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
            />
            {texto && (
              <button type="button" onClick={limparBusca} aria-label="Limpar busca" className="btn btn-icone btn-sm absolute top-1/2 right-1.5 -translate-y-1/2 text-suave">
                <IconeX tamanho={20} />
              </button>
            )}
          </div>
        </div>

        <div role="group" aria-label="Categoria" className="faixa -mx-4 -mb-2 scroll-px-4 px-4 pb-3">
          <button type="button" className="chip" aria-pressed={categoria === null} onClick={() => setCategoria(null)}>Tudo</button>
          {CATEGORIAS.map((c) => (
            <button key={c} type="button" className="chip" aria-pressed={categoria === c} onClick={() => setCategoria(categoria === c ? null : c)}>
              {c}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-1.5">
          <div role="group" aria-label="Distância máxima" className="flex items-center gap-2">
            <span className="mr-1 text-[.9375rem] font-bold text-suave">Até</span>
            {RAIOS.map((r) => (
              <button key={r} type="button" className="chip tabular" aria-pressed={raio === r} onClick={() => definirRaio(r)}>
                {r} km
              </button>
            ))}
          </div>
          <p className="ajuda mt-0">2 km é o que recomendamos: dá para buscar a pé.</p>
        </div>
      </div>

      {!termo && (emAlta.carregando || vitrine.length > 0) && (
        <section aria-labelledby="titulo-em-alta" className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="titulo-em-alta" className="titulo-secao">Saindo agora perto de você</h2>
          </div>
          {emAlta.carregando ? (
            <div className="faixa -mx-4 px-4" aria-hidden="true">
              {[0, 1, 2].map((i) => <div key={i} className="esqueleto h-56 w-[9.5rem] rounded-[1.25rem]" />)}
            </div>
          ) : (
            <ul className="faixa -mx-4 scroll-px-4 px-4 pb-3">
              {vitrine.map((p) => (
                <li key={p.id} className="w-[9.5rem]">
                  <Link to={`/vendedor/${p.vendedor_id}?produto=${p.id}`} className="group flex flex-col gap-2 rounded-[1.25rem]">
                    <Foto url={p.foto_url} nome={p.nome} alt={p.nome} className="aspect-square w-full shadow-[0_12px_24px_-16px_rgb(23_32_51/45%)] transition-transform duration-300 group-hover:-translate-y-0.5" />
                    <div className="flex flex-col gap-0.5 px-0.5">
                      <p className="line-clamp-2 text-[.9375rem] leading-snug font-bold text-tinta">{p.nome}</p>
                      <p className="tabular font-black text-tinta">{reais(p.preco)}</p>
                      <p className="flex gap-1 text-[.8125rem] text-suave">
                        <span className="truncate">{p.loja}</span>
                        <span className="tabular shrink-0">· {p.distancia}</span>
                      </p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <section aria-labelledby="titulo-perto" className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 id="titulo-perto" className="titulo-secao">{termo ? 'Resultado da busca' : 'Perto de você'}</h2>
          <p className="text-sm text-suave" aria-live="polite">
            {busca.dados === null
              ? 'Procurando lojas…'
              : busca.dados.length === 0
                ? `Nenhuma loja até ${raio} km`
                : `${plural(busca.dados.length, 'loja', 'lojas')}${termo ? ` com “${termo}”` : ''} até ${raio} km${busca.dados.length > 1 ? ', da mais perto para a mais longe' : ''}`}
          </p>
        </div>

        {busca.erro && !busca.dados ? (
          <ErroCarga texto={busca.erro} aoTentar={busca.recarregar} />
        ) : busca.carregando ? (
          <div role="status" aria-label="Carregando lojas" className="flex flex-col gap-4">
            <EsqueletoCartaoVendedor />
            <EsqueletoCartaoVendedor />
          </div>
        ) : busca.dados && busca.dados.length === 0 ? (
          <Vazio
            titulo={termo ? `Nada com “${termo}” até ${raio} km` : categoria ? `Ninguém de ${categoria} até ${raio} km` : `Ninguém vendendo até ${raio} km`}
            texto={raio < 5 ? 'Aumente a distância: em 5 km entram os bairros vizinhos.' : termo ? 'Tente outra palavra, como “bolo” ou “marmita”.' : 'Tente outra categoria.'}
            acao={
              <div className="flex flex-wrap gap-2">
                {raio < 5 && <button type="button" className="btn btn-escuro btn-sm" onClick={() => definirRaio(5)}>Ver até 5 km</button>}
                {termo && <button type="button" className="btn btn-linha btn-sm" onClick={limparBusca}>Limpar busca</button>}
                {categoria && <button type="button" className="btn btn-linha btn-sm" onClick={() => setCategoria(null)}>Ver todas as categorias</button>}
              </div>
            }
          />
        ) : (
          <ul aria-busy={busca.buscando} className={`flex flex-col gap-4 transition-opacity entra-lista ${busca.buscando ? 'opacity-60' : ''}`}>
            {(busca.dados ?? []).map((v) => (
              <li key={v.id}>
                <CartaoVendedor v={v} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <BlocoBairro bairro={local.bairro} />

      <p className="flex items-start gap-2.5 px-1 text-sm leading-relaxed text-suave">
        <span className="mt-0.5 text-fraco"><IconeEscudo tamanho={18} /></span>
        Você vê o bairro e a distância aproximada. O endereço de quem vende fica protegido.
      </p>
    </section>
  )
}

/** Confiança com número de verdade (vem do banco), sem promessa vaga. */
function BlocoBairro({ bairro }: { bairro: string }) {
  const numeros = useAoVivo(() => {
    const e = ler()
    return { entregues: e.pedidos.filter((p) => p.status === 'entregue').length, lojas: e.vendedores.length }
  })
  return (
    <aside className="relative overflow-hidden rounded-[2rem] bg-tinta p-6 text-papel shadow-[0_24px_50px_-28px_rgb(23_32_51/80%)]">
      <div aria-hidden="true" className="absolute -top-16 -right-16 size-48 rounded-full border-[28px] border-white/[.06]" />
      <p className="sobretitulo text-marca-fg">Feito no bairro</p>
      <p className="mt-3 text-[1.375rem] leading-tight font-black tracking-[-.035em] text-balance">Sem taxa para quem vende: o dinheiro fica no bairro.</p>
      <p className="mt-2 leading-relaxed text-papel/75">Você paga direto a quem faz, por Pix ou dinheiro.</p>
      <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-white/10 pt-5">
        <div>
          <dt className="sr-only">Pedidos entregues</dt>
          <dd className="numero-grande">{numeros.entregues}</dd>
          <dd className="mt-1 text-sm text-papel/70">pedidos entregues entre vizinhos</dd>
        </div>
        <div>
          <dt className="sr-only">Lojas</dt>
          <dd className="numero-grande">{numeros.lojas}</dd>
          <dd className="mt-1 text-sm text-papel/70">vizinhos vendendo em {bairro} e região</dd>
        </div>
      </dl>
    </aside>
  )
}
