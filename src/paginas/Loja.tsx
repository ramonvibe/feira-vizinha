import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useSessao } from '../lib/sessao'
import { enviarFoto } from '../lib/foto'
import { normalizarWhats, semPais } from '../lib/formato'
import { traduzirErro } from '../lib/erros'
import { CATEGORIAS, type Bairro, type Categoria, type Vendedor, type VendedorLocal } from '../lib/tipos'
import { Aviso, Carregando } from '../componentes/Estados'
import CampoFoto from '../componentes/CampoFoto'
import { IconePino } from '../componentes/icones'

interface Coord {
  lat: number
  lng: number
}
type OrigemCoord = 'salvo' | 'gps' | 'bairro'

export default function Loja() {
  const { user, recarregar } = useSessao()
  const navigate = useNavigate()

  const [pronto, setPronto] = useState(false)
  const [bairros, setBairros] = useState<Bairro[]>([])
  const [nomeLoja, setNomeLoja] = useState('')
  const [bairro, setBairro] = useState('')
  const [categoria, setCategoria] = useState<Categoria | ''>('')
  const [historia, setHistoria] = useState('')
  const [whats, setWhats] = useState('')
  const [endereco, setEndereco] = useState('')
  const [fotoAtual, setFotoAtual] = useState<string | null>(null)
  const [foto, setFoto] = useState<File | null>(null)
  const [coord, setCoord] = useState<Coord | null>(null)
  const [origem, setOrigem] = useState<OrigemCoord>('bairro')
  const [bairroSalvo, setBairroSalvo] = useState('')
  const [msgGps, setMsgGps] = useState('')
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)

  const uid = user?.id
  useEffect(() => {
    if (!uid) return
    let ativo = true
    void Promise.all([
      supabase.from('bairros').select('nome,lat,lng').order('nome'),
      supabase.from('vendedores').select('*').eq('id', uid).maybeSingle(),
      supabase.from('vendedor_local').select('*').eq('vendedor_id', uid).maybeSingle(),
    ]).then(([b, v, l]) => {
      if (!ativo) return
      setBairros((b.data as Bairro[] | null) ?? [])
      const loja = v.data as Vendedor | null
      if (loja) {
        setNomeLoja(loja.nome_loja)
        setBairro(loja.bairro)
        setBairroSalvo(loja.bairro)
        setCategoria(loja.categoria)
        setHistoria(loja.historia)
        setWhats(semPais(loja.whatsapp))
        setFotoAtual(loja.foto_url)
      }
      const local = l.data as VendedorLocal | null
      if (local) {
        setEndereco(local.endereco)
        setCoord({ lat: local.lat, lng: local.lng })
        setOrigem('salvo')
      }
      setPronto(true)
    })
    return () => {
      ativo = false
    }
  }, [uid])

  if (!pronto) return <Carregando />

  function usarGps() {
    if (!navigator.geolocation) {
      setMsgGps('Seu aparelho não deixa pegar a localização. Vamos usar o centro do bairro.')
      return
    }
    setMsgGps('Buscando sua localização…')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoord({ lat: pos.coords.latitude, lng: pos.coords.longitude })
        setOrigem('gps')
        setMsgGps('Localização pega. Só a distância aproximada aparece para os clientes.')
      },
      () => setMsgGps('Não consegui pegar a localização. Vamos usar o centro do bairro.'),
      { timeout: 10000 },
    )
  }

  async function salvar(e: FormEvent) {
    e.preventDefault()
    setErro('')
    const nome = nomeLoja.trim()
    const numero = normalizarWhats(whats)
    const centro = bairros.find((b) => b.nome === bairro)
    if (nome.length < 2) return setErro('Escreva o nome da loja (pelo menos 2 letras).')
    if (!centro) return setErro('Escolha o seu bairro.')
    if (!categoria) return setErro('Escolha a categoria da loja.')
    if (!numero) return setErro('O WhatsApp parece incompleto. Escreva com DDD, só números. Exemplo: 81 91234 5678.')
    if (!uid) return

    // GPS escolhido vale sempre; coordenada salva só vale se o bairro não mudou; senão, centro do bairro.
    const usaCoord = origem === 'gps' || (origem === 'salvo' && bairro === bairroSalvo)
    const destino: Coord = usaCoord && coord ? coord : { lat: centro.lat, lng: centro.lng }

    setSalvando(true)
    try {
      const fotoUrl = foto ? await enviarFoto(foto, uid) : fotoAtual
      const v = await supabase.from('vendedores').upsert({
        id: uid,
        nome_loja: nome,
        bairro,
        categoria,
        historia: historia.trim(),
        whatsapp: numero,
        foto_url: fotoUrl,
      })
      if (v.error) throw v.error
      const l = await supabase.from('vendedor_local').upsert({
        vendedor_id: uid,
        endereco: endereco.trim(),
        lat: destino.lat,
        lng: destino.lng,
      })
      if (l.error) throw l.error
      await recarregar()
      navigate('/painel')
    } catch (err) {
      setErro(traduzirErro(err))
      setSalvando(false)
    }
  }

  return (
    <form onSubmit={salvar} className="flex flex-col gap-5">
      <h1 className="text-3xl font-extrabold text-marinho">{bairroSalvo ? 'Minha loja' : 'Cadastre sua loja'}</h1>

      <div className="vidro flex flex-col gap-4 p-5">
        <div>
          <label htmlFor="nomeLoja" className="rotulo">Nome da loja</label>
          <input id="nomeLoja" className="campo" required maxLength={60} value={nomeLoja} onChange={(e) => setNomeLoja(e.target.value)} />
        </div>

        <div>
          <label htmlFor="bairro" className="rotulo">Bairro</label>
          <select id="bairro" className="campo" required value={bairro} onChange={(e) => { setBairro(e.target.value); if (origem === 'gps') setOrigem('bairro') }}>
            <option value="" disabled>Escolha seu bairro</option>
            {bairros.map((b) => (
              <option key={b.nome} value={b.nome}>{b.nome}</option>
            ))}
          </select>
        </div>

        <div role="group" aria-labelledby="rotulo-categoria">
          <span id="rotulo-categoria" className="rotulo">Categoria</span>
          <div className="flex flex-wrap gap-2">
            {CATEGORIAS.map((c) => (
              <button key={c} type="button" className="chip min-h-12 px-5" aria-pressed={categoria === c} onClick={() => setCategoria(c)}>
                {c}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="historia" className="rotulo">Sua história</label>
          <textarea id="historia" className="campo" maxLength={600} value={historia} onChange={(e) => setHistoria(e.target.value)} aria-describedby="contador" />
          <p id="contador" className="tabular mt-1 text-suave">{historia.length} de 600 letras</p>
        </div>

        <div>
          <label htmlFor="whats" className="rotulo">WhatsApp (com DDD, só números)</label>
          <input id="whats" className="campo" type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="81 91234 5678" required value={whats} onChange={(e) => setWhats(e.target.value)} />
        </div>

        <CampoFoto id="foto-loja" rotulo="Foto da loja (opcional)" textoBotao="Escolher foto" arquivo={foto} urlAtual={fotoAtual} aoEscolher={setFoto} />
      </div>

      <div className="vidro flex flex-col gap-4 p-5">
        <h2 className="text-xl font-bold text-marinho">Onde você fica</h2>
        <button type="button" className="btn btn-vidro w-full" onClick={usarGps}>
          <IconePino />
          Usar minha localização
        </button>
        <p aria-live="polite" className="text-suave">
          {msgGps || 'Se não usar, vamos usar o centro do bairro. Os clientes só veem a distância aproximada.'}
        </p>
        <div>
          <label htmlFor="endereco" className="rotulo">Endereço (opcional)</label>
          <input id="endereco" className="campo" autoComplete="street-address" value={endereco} onChange={(e) => setEndereco(e.target.value)} aria-describedby="dica-endereco" />
          <p id="dica-endereco" className="mt-1 text-suave">Só você vê. Ninguém mais tem acesso.</p>
        </div>
      </div>

      <Aviso tipo="erro">{erro}</Aviso>
      <button type="submit" className="btn btn-destaque w-full" disabled={salvando}>
        {salvando ? 'Salvando…' : 'Salvar loja'}
      </button>
    </form>
  )
}
