import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { ajustarEstoque, mensagemDe, meusProdutos } from '../dados/api'
import { useDados } from '../lib/dados'
import { reais } from '../lib/formato'
import { useSessao } from '../lib/sessao'
import type { Produto } from '../lib/tipos'
import { IconeLapis, IconeLupa, IconeMais, IconeMenos } from '../componentes/icones'
import { CabecalhoTela, ErroCarga, Esqueleto, Foto, useToast, Vazio } from '../componentes/ui'

function semAcento(t: string) {
  return t.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
}

// Estoque: −/+ salva na hora (otimista), sem abrir formulário. Toque no nome ou no lápis para editar.
export default function Estoque() {
  const { temLoja } = useSessao()
  const carga = useDados(() => meusProdutos(), [])
  const toast = useToast()
  const [params] = useSearchParams()
  const repor = params.get('repor')
  const [termo, setTermo] = useState('')
  // quantidade mostrada antes de o banco confirmar (toque rápido não espera a rede)
  const [otimista, setOtimista] = useState<Record<string, number>>({})
  const rolou = useRef(false)
  const toques = useRef<Record<string, number>>({})

  // Veio do atalho "Repor": rola até o produto e põe o foco no "+".
  useEffect(() => {
    if (!repor || !carga.dados || rolou.current) return
    rolou.current = true
    const el = document.getElementById(`linha-${repor}`)
    el?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    el?.querySelector<HTMLButtonElement>('[data-mais]')?.focus({ preventScroll: true })
  }, [repor, carga.dados])

  if (!temLoja) return <Navigate to="/loja" replace />

  async function ajustar(p: Produto, atual: number, delta: number) {
    const alvo = Math.max(0, Math.min(9999, atual + delta))
    if (alvo === atual) return
    setOtimista((o) => ({ ...o, [p.id]: alvo }))
    const meu = (toques.current[p.id] = (toques.current[p.id] ?? 0) + 1)
    try {
      await ajustarEstoque(p.id, delta)
      // a lista recarrega sozinha em seguida; a versão otimista sai depois disso, se não houve outro toque
      setTimeout(() => {
        if (toques.current[p.id] !== meu) return
        setOtimista((o) => {
          const { [p.id]: _fora, ...resto } = o
          return resto
        })
      }, 1500)
    } catch (e) {
      setOtimista((o) => {
        const { [p.id]: _fora, ...resto } = o
        return resto
      })
      toast({ texto: mensagemDe(e), tipo: 'erro' })
    }
  }

  const produtos = carga.dados ?? []
  const comQtd = produtos.map((p) => ({ p, qtd: otimista[p.id] ?? p.quantidade }))
  const busca = semAcento(termo.trim())
  const lista = busca ? comQtd.filter(({ p }) => semAcento(p.nome).includes(busca)) : comQtd
  const esgotados = comQtd.filter((x) => x.qtd === 0).length
  const acabando = comQtd.filter((x) => x.qtd > 0 && x.qtd <= 2).length

  return (
    <section className="flex flex-col gap-5 entra">
      <div className="flex flex-col gap-2">
        <CabecalhoTela titulo="Estoque" />
        {produtos.length > 0 && (
          <p className="text-[.9375rem] text-suave" aria-live="polite">
            {produtos.length} {produtos.length === 1 ? 'produto' : 'produtos'}
            {esgotados > 0 && <> · <strong className="font-bold text-tinta">{esgotados} {esgotados === 1 ? 'esgotado' : 'esgotados'}</strong></>}
            {acabando > 0 && <> · {acabando} acabando</>}
          </p>
        )}
      </div>

      {carga.carregando ? (
        <Esqueleto linhas={4} altura="h-32" />
      ) : carga.erro ? (
        <ErroCarga texto={carga.erro} aoTentar={carga.recarregar} />
      ) : produtos.length === 0 ? (
        <Vazio
          titulo="Sua loja ainda não tem produtos"
          texto="Cadastre o primeiro agora: foto, nome, preço e quantidade. Leva menos de 2 minutos e ele já aparece para os vizinhos."
          acao={<Link to="/produto/novo" className="btn btn-marca mt-1 w-full"><IconeMais tamanho={20} /> Cadastrar primeiro produto</Link>}
        />
      ) : (
        <>
          {produtos.length > 6 && (
            <div>
              <label htmlFor="busca-estoque" className="rotulo">Procurar produto</label>
              <div className="relative">
                <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-suave"><IconeLupa tamanho={20} /></span>
                <input id="busca-estoque" type="search" className="campo pl-12" placeholder="Ex.: marmita" value={termo} onChange={(e) => setTermo(e.target.value)} />
              </div>
            </div>
          )}

          {lista.length === 0 ? (
            <Vazio titulo={`Nada com "${termo.trim()}"`} texto="Confira a escrita ou apague a busca para ver todos os produtos." acao={<button type="button" className="btn btn-linha" onClick={() => setTermo('')}>Ver todos</button>} />
          ) : (
            <ul className="flex flex-col gap-3 entra-lista">
              {lista.map(({ p, qtd }) => (
                <LinhaProduto key={p.id} p={p} qtd={qtd} destaque={p.id === repor} aoAjustar={(d) => ajustar(p, qtd, d)} />
              ))}
            </ul>
          )}

          <Link to="/produto/novo" className="btn btn-marca min-h-14 w-full text-lg">
            <IconeMais tamanho={22} /> Cadastrar produto
          </Link>
        </>
      )}
    </section>
  )
}

function LinhaProduto({ p, qtd, destaque, aoAjustar }: { p: Produto; qtd: number; destaque: boolean; aoAjustar: (delta: number) => void }) {
  const situacao =
    qtd === 0 ? <span className="selo esgotado">Esgotado</span>
    : qtd === 1 ? <span className="selo status-aceito">Última unidade</span>
    : qtd <= 2 ? <span className="selo status-aceito">Últimas {qtd}</span>
    : <span className="text-sm font-semibold text-suave">Em estoque</span>

  return (
    <li id={`linha-${p.id}`} className={`cartao flex flex-col gap-3 p-3 transition-shadow ${destaque ? 'ring-2 ring-marca ring-offset-2 ring-offset-papel' : ''}`}>
      <div className="flex items-center gap-3">
        <Link to={`/produto/${p.id}`} tabIndex={-1} aria-hidden="true" className="shrink-0">
          <Foto url={p.foto_url} nome={p.nome} className={`h-16 w-16 ${qtd === 0 ? 'grayscale-[.6]' : ''}`} />
        </Link>
        <div className="min-w-0 flex-1">
          <Link to={`/produto/${p.id}`} className="line-clamp-2 font-bold leading-snug text-tinta underline-offset-4 hover:underline">
            {p.nome}
          </Link>
          <p className="tabular mt-0.5 text-[.9375rem] text-suave">
            {reais(p.preco)} <span className="text-fraco">/ {p.unidade}</span>
          </p>
        </div>
        <Link to={`/produto/${p.id}`} className="btn btn-fantasma btn-icone shrink-0 text-suave" aria-label={`Editar ${p.nome}`}>
          <IconeLapis tamanho={20} />
        </Link>
      </div>
      <div className="flex items-center justify-between gap-3 rounded-2xl bg-papel py-1.5 pr-1.5 pl-3.5">
        <div className="flex min-w-0 items-center gap-2">{situacao}</div>
        <div className="flex items-center gap-1" role="group" aria-label={`Quantidade de ${p.nome}`}>
          <button type="button" className="btn btn-icone btn-linha" aria-label={`Tirar um de ${p.nome}`} disabled={qtd <= 0} onClick={() => aoAjustar(-1)}>
            <IconeMenos tamanho={20} />
          </button>
          <span data-testid={`estoque-${p.id}`} className="tabular min-w-12 text-center text-xl font-black tracking-[-.03em] text-tinta" aria-live="polite">
            {qtd}
          </span>
          <button type="button" data-mais className="btn btn-icone btn-linha" aria-label={`Mais um de ${p.nome}`} disabled={qtd >= 9999} onClick={() => aoAjustar(1)}>
            <IconeMais tamanho={20} />
          </button>
        </div>
      </div>
    </li>
  )
}
