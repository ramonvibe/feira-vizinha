import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { rotaInicial, useSessao } from '../lib/sessao'
import { CATEGORIAS, type Bairro, type Categoria, type VendedorBusca } from '../lib/tipos'
import Avatar from '../componentes/Avatar'
import { Carregando, EsqueletoLista, Erro } from '../componentes/Estados'
import { IconeLupa, IconePino } from '../componentes/icones'

interface Local {
  lat: number
  lng: number
  origem: 'gps' | 'bairro'
  bairro?: string
}

const RAIOS = [1, 2, 5] as const

function ler<T>(chave: string, padrao: T): T {
  try {
    const v = localStorage.getItem(chave)
    return v ? (JSON.parse(v) as T) : padrao
  } catch {
    return padrao
  }
}
function guardar(chave: string, valor: unknown) {
  try {
    localStorage.setItem(chave, JSON.stringify(valor))
  } catch {
    /* sem armazenamento: só não lembra */
  }
}

export default function Inicio() {
  const { carregando, perfil, temLoja } = useSessao()

  const [local, setLocal] = useState<Local | null>(() => ler<Local | null>('fv:local', null))
  const [raio, setRaio] = useState<number>(() => ler<number>('fv:raio', 2))
  const [categoria, setCategoria] = useState<Categoria | null>(null)
  const [termo, setTermo] = useState('')
  const [termoAtraso, setTermoAtraso] = useState('')
  const [bairros, setBairros] = useState<Bairro[]>([])
  const [msgLocal, setMsgLocal] = useState('')
  const [lista, setLista] = useState<VendedorBusca[] | null>(null)
  const [erro, setErro] = useState(false)
  const [tentativa, setTentativa] = useState(0)

  useEffect(() => {
    void supabase
      .from('bairros')
      .select('nome,lat,lng')
      .order('nome')
      .then(({ data }) => setBairros((data as Bairro[] | null) ?? []))
  }, [])

  // Espera 300 ms sem digitar antes de buscar.
  useEffect(() => {
    const t = setTimeout(() => setTermoAtraso(termo.trim()), 300)
    return () => clearTimeout(t)
  }, [termo])

  useEffect(() => {
    if (!local) return
    let ativo = true
    setLista(null)
    setErro(false)
    void supabase
      .rpc('buscar_vendedores', {
        p_lat: local.lat,
        p_lng: local.lng,
        p_raio_km: raio,
        p_categoria: categoria,
        p_termo: termoAtraso || null,
      })
      .then(({ data, error }) => {
        if (!ativo) return // resposta antiga: já mudou o filtro
        if (error) setErro(true)
        else setLista((data as VendedorBusca[] | null) ?? [])
      })
    return () => {
      ativo = false
    }
  }, [local, raio, categoria, termoAtraso, tentativa])

  if (carregando) return <Carregando />
  if (perfil?.papel === 'vendedor') return <Navigate to={rotaInicial(perfil, temLoja)} replace />

  function escolherLocal(novo: Local) {
    setLocal(novo)
    guardar('fv:local', novo)
  }
  function escolherRaio(r: number) {
    setRaio(r)
    guardar('fv:raio', r)
  }
  function usarGps() {
    if (!navigator.geolocation) {
      setMsgLocal('Seu aparelho não deixa pegar a localização. Escolha o bairro na lista.')
      return
    }
    setMsgLocal('Buscando sua localização…')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        escolherLocal({ lat: pos.coords.latitude, lng: pos.coords.longitude, origem: 'gps' })
        setMsgLocal('')
      },
      () => setMsgLocal('Não consegui pegar sua localização. Escolha o bairro na lista.'),
      { timeout: 10000, maximumAge: 300000 },
    )
  }
  function escolherBairro(nome: string) {
    const b = bairros.find((x) => x.nome === nome)
    if (b) escolherLocal({ lat: b.lat, lng: b.lng, origem: 'bairro', bairro: b.nome })
  }

  return (
    <section className="flex flex-col gap-5">
      <h1 className="text-3xl font-extrabold text-marinho">Compre de quem faz, perto de você</h1>

      <div className="vidro flex flex-col gap-4 p-4">
        <div className="relative">
          <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-suave">
            <IconeLupa />
          </span>
          <input
            data-testid="busca"
            type="search"
            aria-label="Buscar produto ou vendedor"
            placeholder="Buscar produto ou vendedor"
            className="campo pl-11"
            value={termo}
            onChange={(e) => setTermo(e.target.value)}
          />
        </div>

        <div role="group" aria-label="Categoria" className="flex flex-wrap gap-2">
          {CATEGORIAS.map((c) => (
            <button
              key={c}
              type="button"
              className="chip"
              aria-pressed={categoria === c}
              onClick={() => setCategoria(categoria === c ? null : c)}
            >
              {c}
            </button>
          ))}
        </div>

        <div role="group" aria-label="Distância" className="flex flex-wrap items-center gap-2">
          <span className="font-bold text-marinho">Até</span>
          {RAIOS.map((r) => (
            <button key={r} type="button" className="chip" aria-pressed={raio === r} onClick={() => escolherRaio(r)}>
              {r} km
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-3">
          <button type="button" className="btn btn-vidro w-full" onClick={usarGps}>
            <IconePino />
            Usar minha localização
          </button>
          <div>
            <label htmlFor="bairro" className="rotulo">Escolha seu bairro</label>
            <select
              id="bairro"
              className="campo"
              value={local?.origem === 'bairro' ? (local.bairro ?? '') : ''}
              onChange={(e) => escolherBairro(e.target.value)}
            >
              <option value="" disabled>
                Escolha seu bairro
              </option>
              {bairros.map((b) => (
                <option key={b.nome} value={b.nome}>
                  {b.nome}
                </option>
              ))}
            </select>
          </div>
          <p aria-live="polite" className="text-suave">
            {msgLocal}
          </p>
        </div>
      </div>

      <h2 className="text-2xl font-bold text-marinho">Perto de você</h2>

      {!local ? (
        <p className="vidro p-4 text-lg text-suave">
          Diga onde você está para ver quem vende perto. Use sua localização ou escolha o bairro.
        </p>
      ) : erro ? (
        <Erro texto="Não deu para buscar agora. Confira a internet." aoTentar={() => setTentativa((n) => n + 1)} />
      ) : lista === null ? (
        <EsqueletoLista />
      ) : lista.length === 0 ? (
        <div className="vidro flex flex-col gap-3 p-5">
          <p className="text-lg">
            {raio < 5
              ? 'Ninguém vende isso perto de você ainda. Tente aumentar o raio para 5 km.'
              : 'Ninguém vende isso perto de você ainda. Tente outra busca ou outra categoria.'}
          </p>
          {raio < 5 && (
            <button type="button" className="btn btn-principal" onClick={() => escolherRaio(5)}>
              Aumentar para 5 km
            </button>
          )}
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {lista.map((v) => (
            <li key={v.id}>
              <Link to={`/vendedor/${v.id}`} data-testid="cartao-vendedor" className="vidro flex items-center gap-4 p-4">
                <Avatar nome={v.nome_loja} url={v.foto_url} />
                <div className="min-w-0 flex-1">
                  <p className="text-lg font-bold text-marinho">{v.nome_loja}</p>
                  <p className="text-suave">
                    {v.bairro} · {v.categoria}
                  </p>
                  <p data-testid="distancia" className="tabular font-semibold text-terracota-texto">
                    {v.distancia}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
