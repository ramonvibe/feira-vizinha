import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ErroApp, listarBairros, mensagemDe, minhaLoja, obterVendedor, salvarLoja } from '../dados/api'
import { normalizarWhats, semPais } from '../lib/formato'
import { prepararFoto } from '../lib/foto'
import { useSessao } from '../lib/sessao'
import { CATEGORIAS, type Bairro, type Categoria, type Vendedor } from '../lib/tipos'
import CampoFoto from '../componentes/CampoFoto'
import { Aviso, CabecalhoTela, ErroCarga, Esqueleto, useToast } from '../componentes/ui'
import { IconeEscudo, IconeMais, IconeSeta } from '../componentes/icones'
import { telefoneBonito } from '../componentes/vendedor/util'
import { BarraSalvar, Campo, ROLAGEM_SEGURA, ErroCampo, TituloGrupo } from '../componentes/vendedor/form/Campo'
import { ChecklistLoja } from '../componentes/vendedor/form/ChecklistLoja'
import { PreviaLoja } from '../componentes/vendedor/form/PreviaLoja'

type CampoErro = 'nome' | 'categoria' | 'bairro' | 'whatsapp'
type Erros = Partial<Record<CampoErro, string>>
type Fase = 'parado' | 'foto' | 'salvando'

const FOCO: [CampoErro, string][] = [['nome', 'nome-loja'], ['categoria', 'categoria-primeira'], ['bairro', 'bairro'], ['whatsapp', 'whats']]
const MAX_HISTORIA = 600

interface Extras {
  nota: number | null
  avaliacoes: number
  produtos: { nome: string; quantidade: number }[]
}

/** Criar a loja (primeiro acesso) ou editar o perfil público. Uma tela, de cima para baixo. */
export default function Loja() {
  const { perfil } = useSessao()
  const navigate = useNavigate()
  const toast = useToast()

  const [carga, setCarga] = useState<'carregando' | 'pronto' | 'erro'>('carregando')
  const [erroCarga, setErroCarga] = useState('')
  const [tentativa, setTentativa] = useState(0)
  const [bairros, setBairros] = useState<Bairro[]>([])
  const [existente, setExistente] = useState<Vendedor | null>(null)
  const [extras, setExtras] = useState<Extras>({ nota: null, avaliacoes: 0, produtos: [] })

  const [nomeLoja, setNomeLoja] = useState('')
  const [categoria, setCategoria] = useState<Categoria | null>(null)
  const [bairro, setBairro] = useState('')
  const [endereco, setEndereco] = useState('')
  const [whats, setWhats] = useState('')
  const [horario, setHorario] = useState('')
  const [historia, setHistoria] = useState('')
  const [foto, setFoto] = useState<File | null>(null)
  const [fotoAtual, setFotoAtual] = useState<string | null>(null)

  const [erros, setErros] = useState<Erros>({})
  const [erroGeral, setErroGeral] = useState('')
  const [fase, setFase] = useState<Fase>('parado')

  const bairroDoPerfil = perfil?.bairro ?? ''
  useEffect(() => {
    let ativo = true
    Promise.all([minhaLoja(), listarBairros()])
      .then(async ([loja, lista]) => {
        const v = loja.vendedor
        const detalhe = v ? await obterVendedor(v.id, null) : null
        if (!ativo) return
        setBairros(lista)
        setEndereco(loja.endereco)
        if (v) {
          setExistente(v)
          setNomeLoja(v.nome_loja)
          setCategoria(v.categoria)
          setBairro(v.bairro)
          setWhats(telefoneBonito(semPais(v.whatsapp)))
          setHorario(v.horario)
          setHistoria(v.historia)
          setFotoAtual(v.foto_url)
        } else if (lista.some((b) => b.nome === bairroDoPerfil)) {
          setBairro(bairroDoPerfil)
        }
        if (detalhe) setExtras({ nota: detalhe.nota, avaliacoes: detalhe.avaliacoes.length, produtos: detalhe.produtos })
        setCarga('pronto')
      })
      .catch((e: unknown) => {
        if (!ativo) return
        setErroCarga(mensagemDe(e))
        setCarga('erro')
      })
    return () => {
      ativo = false
    }
  }, [tentativa, bairroDoPerfil])

  const fotoPrevia = useMemo(() => (foto ? URL.createObjectURL(foto) : null), [foto])
  useEffect(() => () => {
    if (fotoPrevia) URL.revokeObjectURL(fotoPrevia)
  }, [fotoPrevia])

  const primeiroNome = perfil?.nome.split(' ')[0] ?? ''
  const nova = existente === null
  const semProdutos = extras.produtos.length === 0

  const cabecalho = nova ? (
    <header className="flex flex-col gap-2 pt-1">
      <p className="sobretitulo">Olá, {primeiroNome}</p>
      <h1 className="titulo-tela">Vamos abrir sua loja</h1>
      <p className="apoio">É o que os vizinhos veem antes de pedir. Leva uns 3 minutos, e dá para mudar tudo depois.</p>
    </header>
  ) : (
    <CabecalhoTela
      sobretitulo="Seu perfil público"
      titulo="Minha loja"
      acao={
        <Link to={`/vendedor/${existente.id}`} className="btn btn-linha btn-sm shrink-0">
          Ver como cliente <IconeSeta tamanho={16} />
        </Link>
      }
    />
  )

  if (carga === 'carregando') {
    return (
      <section className="flex flex-col gap-6 entra">
        <div className="flex flex-col gap-3 pt-1">
          <div className="esqueleto h-4 w-28" />
          <div className="esqueleto h-9 w-3/4" />
        </div>
        <Esqueleto linhas={1} altura="h-64" />
        <Esqueleto linhas={2} altura="h-40" />
      </section>
    )
  }
  if (carga === 'erro') {
    return (
      <section className="flex flex-col gap-6 entra">
        <h1 className="titulo-tela">Minha loja</h1>
        <ErroCarga texto={erroCarga} aoTentar={() => { setCarga('carregando'); setTentativa((t) => t + 1) }} />
      </section>
    )
  }

  const ocupado = fase !== 'parado'
  const disponiveis = extras.produtos.filter((p) => p.quantidade > 0)

  function limpar(campo: CampoErro) {
    if (erros[campo]) setErros((e) => ({ ...e, [campo]: undefined }))
    setErroGeral('')
  }

  function validar(): Erros {
    const e: Erros = {}
    if (nomeLoja.trim().length < 3) e.nome = 'Dê um nome para a sua loja, com pelo menos 3 letras. Ex.: Doces da Cida'
    if (!categoria) e.categoria = 'Escolha o que você vende. Dá para trocar depois.'
    if (!bairro) e.bairro = 'Escolha o seu bairro na lista.'
    if (!whats.trim()) e.whatsapp = 'Escreva seu WhatsApp com DDD. Ex.: (81) 90000-0001'
    else if (!normalizarWhats(whats)) e.whatsapp = 'Faltam números. Escreva com DDD, assim: (81) 90000-0001'
    return e
  }

  function focarPrimeiro(e: Erros) {
    const alvo = FOCO.find(([c]) => e[c])
    const el = alvo ? document.getElementById(alvo[1]) : null
    if (!el) return
    el.focus({ preventScroll: true })
    el.scrollIntoView({ block: 'center' })
  }

  async function salvar(ev: FormEvent) {
    ev.preventDefault()
    if (ocupado) return
    const e = validar()
    setErros(e)
    setErroGeral('')
    const numero = normalizarWhats(whats)
    if (Object.keys(e).length > 0 || !categoria || !numero) return focarPrimeiro(e)

    let fotoUrl = fotoAtual
    if (foto) {
      setFase('foto')
      try {
        fotoUrl = await prepararFoto(foto)
      } catch {
        setFase('parado')
        setErroGeral('Não deu para usar essa foto. Tente outra, ou salve sem foto e ponha depois.')
        return
      }
    }
    setFase('salvando')
    try {
      await salvarLoja({ nome_loja: nomeLoja, bairro, categoria, historia, whatsapp: numero, horario, endereco, foto_url: fotoUrl })
      if (semProdutos) {
        toast({ tipo: 'ok', texto: nova ? 'Loja criada. Agora o primeiro produto.' : 'Loja salva. Falta só o primeiro produto.' })
        navigate('/produto/novo')
      } else {
        toast({ tipo: 'ok', texto: 'Loja salva. Os vizinhos já veem as mudanças.' })
        navigate('/painel')
      }
    } catch (err) {
      setFase('parado')
      const msg = mensagemDe(err)
      const codigo = err instanceof ErroApp ? err.codigo : ''
      if (codigo === 'nome' || codigo === 'bairro' || codigo === 'whatsapp') {
        const novo = { [codigo]: msg }
        setErros(novo)
        focarPrimeiro(novo)
      } else {
        setErroGeral(msg)
      }
    }
  }

  const textoBotao = fase === 'foto' ? 'Preparando a foto…' : fase === 'salvando' ? 'Salvando…' : nova ? 'Criar minha loja' : 'Salvar loja'

  return (
    <section className="flex flex-col gap-6 entra">
      {cabecalho}

      {(nova || semProdutos) && (
        <ChecklistLoja
          lojaFeita={!nova}
          acao={!nova ? (
            <Link to="/produto/novo" className="btn btn-linha w-full">
              <IconeMais tamanho={20} /> Cadastrar primeiro produto
            </Link>
          ) : undefined}
        />
      )}

      <form onSubmit={salvar} noValidate className={`flex flex-col gap-5 ${ROLAGEM_SEGURA}`}>
        <div className="cartao flex flex-col gap-6 p-5">
          <TituloGrupo titulo="Como os vizinhos te encontram" />
          <CampoFoto
            id="foto-loja" formato="capa" rotulo="Foto da loja" opcional
            textoBotao="Escolher uma foto" convite="Uma foto do que você faz de melhor. Aparece no topo da sua loja."
            arquivo={foto} urlAtual={fotoAtual} aoEscolher={setFoto}
          />

          <Campo id="nome-loja" rotulo="Nome da loja" exemplo="Ex.: Marmitas da Dona Marta, Doces da Cida" erro={erros.nome}>
            {(l) => (
              <input {...l} className="campo" maxLength={60} autoComplete="organization" autoCapitalize="words" value={nomeLoja}
                onChange={(e) => { setNomeLoja(e.target.value); limpar('nome') }} />
            )}
          </Campo>

          <div role="group" aria-labelledby="rotulo-categoria-loja" aria-describedby={erros.categoria ? 'categoria-erro' : undefined} className="flex flex-col">
            <span id="rotulo-categoria-loja" className="rotulo">O que você vende?</span>
            <div className="flex flex-wrap gap-2">
              {CATEGORIAS.map((c, i) => (
                <button key={c} id={i === 0 ? 'categoria-primeira' : undefined} type="button" className="chip" aria-pressed={categoria === c}
                  onClick={() => { setCategoria(c); limpar('categoria') }}>
                  {c}
                </button>
              ))}
            </div>
            <ErroCampo id="categoria-erro" erro={erros.categoria} />
          </div>
        </div>

        <div className="cartao flex flex-col gap-6 p-5">
          <TituloGrupo titulo="Onde você fica" />
          <div className="aviso aviso-ok">
            <span className="mt-0.5"><IconeEscudo tamanho={22} /></span>
            <p className="min-w-0">
              <strong className="font-extrabold">Só você vê o seu endereço.</strong>{' '}
              <span className="font-medium">O cliente vê só o bairro e a distância aproximada.</span>
            </p>
          </div>

          <Campo id="bairro" rotulo="Bairro" erro={erros.bairro} ajuda="Aparece na sua loja, junto com a distância.">
            {(l) => (
              <select {...l} className="campo" value={bairro} onChange={(e) => { setBairro(e.target.value); limpar('bairro') }}>
                <option value="" disabled>Escolha seu bairro</option>
                {bairros.map((b) => <option key={b.nome} value={b.nome}>{b.nome}</option>)}
              </select>
            )}
          </Campo>

          <Campo id="endereco" rotulo="Endereço" opcional exemplo="Rua e número. Ex.: Rua das Flores, 120" ajuda="Ajuda a calcular a distância até os vizinhos.">
            {(l) => (
              <input {...l} className="campo" maxLength={120} autoComplete="street-address" value={endereco} onChange={(e) => setEndereco(e.target.value)} />
            )}
          </Campo>
        </div>

        <div className="cartao flex flex-col gap-6 p-5">
          <TituloGrupo titulo="Como falar com você" texto="Pagamento e entrega são combinados com o cliente pelo WhatsApp." />
          <Campo id="whats" rotulo="WhatsApp" exemplo="Com DDD. Ex.: (81) 90000-0001" erro={erros.whatsapp} ajuda="Cada pedido vem com um botão para falar com você.">
            {(l) => (
              <input {...l} className="campo tabular" type="tel" inputMode="tel" autoComplete="tel-national" maxLength={20} value={whats}
                onChange={(e) => { setWhats(e.target.value); limpar('whatsapp') }}
                onBlur={() => { const n = normalizarWhats(whats); if (n) setWhats(telefoneBonito(semPais(n))) }} />
            )}
          </Campo>

          <Campo id="horario" rotulo="Quando você atende" opcional exemplo="Ex.: Seg a sáb, das 10h às 14h" ajuda="Se deixar em branco, aparece “Combine pelo WhatsApp”.">
            {(l) => (
              <input {...l} className="campo" maxLength={60} autoComplete="off" value={horario} onChange={(e) => setHorario(e.target.value)} />
            )}
          </Campo>
        </div>

        <div className="cartao flex flex-col gap-4 p-5">
          <Campo
            id="historia"
            rotulo="Sua história"
            opcional
            exemplo="Ex.: Aprendi a cozinhar com minha avó. Faço tudo de manhã, com tempero de casa."
            ajuda={
              <span className="flex items-start justify-between gap-3">
                <span>Clientes confiam mais quando conhecem quem faz.</span>
                <span className="tabular shrink-0">{historia.length}/{MAX_HISTORIA}</span>
              </span>
            }
          >
            {(l) => (
              <textarea {...l} className="campo" rows={4} maxLength={MAX_HISTORIA} value={historia} onChange={(e) => setHistoria(e.target.value)} />
            )}
          </Campo>
        </div>

        <PreviaLoja
          nome={nomeLoja} dono={existente?.dono ?? primeiroNome} categoria={categoria} bairro={bairro} fotoUrl={fotoPrevia ?? fotoAtual}
          nota={extras.nota} avaliacoes={extras.avaliacoes} destaques={disponiveis.map((p) => p.nome)} disponiveis={disponiveis.length}
        />

        <BarraSalvar>
          {erroGeral && <Aviso tipo="erro">{erroGeral}</Aviso>}
          <button type="submit" className="btn btn-marca w-full" disabled={ocupado}>{textoBotao}</button>
          <p className="sr-only" aria-live="polite">{ocupado ? textoBotao : ''}</p>
        </BarraSalvar>
      </form>
    </section>
  )
}
