import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { ErroApp, excluirProduto, mensagemDe, minhaLoja, obterProduto, salvarProduto } from '../dados/api'
import { parsePreco, precoParaCampo } from '../lib/formato'
import { prepararFoto } from '../lib/foto'
import { useSessao } from '../lib/sessao'
import { CATEGORIAS, type Categoria, type Produto } from '../lib/tipos'
import CampoFoto from '../componentes/CampoFoto'
import { Aviso, CabecalhoTela, ErroCarga, Esqueleto, useToast, Vazio } from '../componentes/ui'
import { IconeLixeira, IconeMais } from '../componentes/icones'
import { BarraSalvar, Campo, ROLAGEM_SEGURA } from '../componentes/vendedor/form/Campo'
import { CampoQuantidade } from '../componentes/vendedor/form/CampoQuantidade'
import { EscolhaUnidade } from '../componentes/vendedor/form/EscolhaUnidade'
import { OUTRA, UNIDADES, unidadePadrao } from '../componentes/vendedor/form/unidades'
import { PreviaProduto } from '../componentes/vendedor/form/PreviaProduto'

type CampoErro = 'nome' | 'preco' | 'unidade' | 'quantidade'
type Erros = Partial<Record<CampoErro, string>>
type Fase = 'parado' | 'foto' | 'salvando' | 'apagando'

// Ordem em que o foco vai para o primeiro campo com erro.
const ORDEM: [CampoErro, string][] = [['nome', 'nome'], ['preco', 'preco'], ['unidade', 'unidade-outra'], ['quantidade', 'quantidade']]

// Rascunho do produto novo: se tocar o telefone no meio do cadastro, nada se perde (a foto, sim: é grande demais).
const CHAVE_RASCUNHO = 'fv:rascunho-produto'
interface Rascunho {
  nome: string
  preco: string
  unidade: string
  outra: string
  quantidade: number
  categoria: Categoria
  descricao: string
}
function lerRascunho(): Rascunho | null {
  try {
    const r = JSON.parse(sessionStorage.getItem(CHAVE_RASCUNHO) ?? 'null') as Rascunho | null
    return r && (r.nome.trim() || r.preco.trim()) ? r : null
  } catch {
    return null
  }
}
function apagarRascunho() {
  try {
    sessionStorage.removeItem(CHAVE_RASCUNHO)
  } catch {
    /* modo privado: sem rascunho */
  }
}

/** Uma tela só, de cima para baixo, para cadastrar e editar (RNF02: produto novo em até 2 minutos). */
export default function ProdutoForm() {
  const { id } = useParams() // sem id = /produto/novo
  const { temLoja } = useSessao()
  const navigate = useNavigate()
  const toast = useToast()

  const [carga, setCarga] = useState<'carregando' | 'pronto' | 'nao_encontrado' | 'erro'>('carregando')
  const [erroCarga, setErroCarga] = useState('')
  const [tentativa, setTentativa] = useState(0)
  const [dono, setDono] = useState('a vendedora')
  const [categoriaLoja, setCategoriaLoja] = useState<Categoria | null>(null)
  const [original, setOriginal] = useState<Produto | null>(null)
  const [restaurado, setRestaurado] = useState(false)

  const [nome, setNome] = useState('')
  const [preco, setPreco] = useState('')
  const [unidade, setUnidade] = useState<string>('un')
  const [outra, setOutra] = useState('')
  const [quantidade, setQuantidade] = useState(10)
  const [categoria, setCategoria] = useState<Categoria>('Comida')
  const [descricao, setDescricao] = useState('')
  const [comDescricao, setComDescricao] = useState(false)
  const [foto, setFoto] = useState<File | null>(null)
  const [fotoAtual, setFotoAtual] = useState<string | null>(null)

  const [erros, setErros] = useState<Erros>({})
  const [erroGeral, setErroGeral] = useState('')
  const [fase, setFase] = useState<Fase>('parado')
  const [confirmaApagar, setConfirmaApagar] = useState(false)
  const refApagar = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (confirmaApagar) refApagar.current?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, [confirmaApagar])

  useEffect(() => {
    let ativo = true
    Promise.all([minhaLoja(), id ? obterProduto(id) : Promise.resolve(null)]).then(
      ([loja, p]) => {
        if (!ativo) return
        const v = loja.vendedor
        if (v) {
          setDono(v.dono)
          setCategoriaLoja(v.categoria)
        }
        if (p) {
          setOriginal(p)
          setNome(p.nome)
          setPreco(precoParaCampo(p.preco))
          const conhecida = (UNIDADES as readonly string[]).includes(p.unidade)
          setUnidade(conhecida ? p.unidade : OUTRA)
          setOutra(conhecida ? '' : p.unidade)
          setQuantidade(p.quantidade)
          setCategoria(p.categoria)
          setDescricao(p.descricao)
          setComDescricao(p.descricao.trim() !== '')
          setFotoAtual(p.foto_url)
        } else {
          const r = lerRascunho()
          if (r) {
            setNome(r.nome)
            setPreco(r.preco)
            setUnidade(r.unidade)
            setOutra(r.outra)
            setQuantidade(r.quantidade)
            setCategoria(r.categoria)
            setDescricao(r.descricao)
            setComDescricao(r.descricao.trim() !== '')
            setRestaurado(true)
          } else if (v) {
            // Defaults que a gente recomenda: a categoria da loja e a unidade mais comum nela.
            setCategoria(v.categoria)
            setUnidade(unidadePadrao(v.categoria))
          }
        }
        setCarga('pronto')
      },
      (e: unknown) => {
        if (!ativo) return
        if (e instanceof ErroApp && e.codigo === 'nao_encontrado') return setCarga('nao_encontrado')
        setErroCarga(mensagemDe(e))
        setCarga('erro')
      },
    )
    return () => {
      ativo = false
    }
  }, [id, tentativa])

  // Guarda o rascunho do produto novo a cada mudança.
  useEffect(() => {
    if (id || carga !== 'pronto') return
    const r: Rascunho = { nome, preco, unidade, outra, quantidade, categoria, descricao }
    try {
      if (nome.trim() || preco.trim()) sessionStorage.setItem(CHAVE_RASCUNHO, JSON.stringify(r))
    } catch {
      /* sem espaço ou modo privado: segue sem rascunho */
    }
  }, [id, carga, nome, preco, unidade, outra, quantidade, categoria, descricao])

  const fotoPrevia = useMemo(() => (foto ? URL.createObjectURL(foto) : null), [foto])
  useEffect(() => () => {
    if (fotoPrevia) URL.revokeObjectURL(fotoPrevia)
  }, [fotoPrevia])

  if (!temLoja) return <Navigate to="/loja" replace />

  const voltar = '/painel/estoque'
  const cabecalho = (
    <CabecalhoTela voltar={voltar} sobretitulo={id ? 'Seu estoque' : 'Novo no cardápio'} titulo={id ? 'Editar produto' : 'Cadastrar produto'} />
  )

  if (carga === 'carregando') {
    return (
      <section className="flex flex-col gap-6 entra">
        {cabecalho}
        <Esqueleto linhas={1} altura="h-56" />
        <Esqueleto linhas={3} altura="h-14" />
      </section>
    )
  }
  if (carga === 'nao_encontrado') {
    return (
      <section className="flex flex-col gap-6 entra">
        {cabecalho}
        <Vazio
          titulo="Esse produto não está mais na sua loja"
          texto="Ele pode ter sido apagado em outro celular. Seus outros produtos continuam no estoque."
          acao={<Link to={voltar} className="btn btn-linha">Ver meu estoque</Link>}
        />
      </section>
    )
  }
  if (carga === 'erro') {
    return (
      <section className="flex flex-col gap-6 entra">
        {cabecalho}
        <ErroCarga texto={erroCarga} aoTentar={() => { setCarga('carregando'); setTentativa((t) => t + 1) }} />
      </section>
    )
  }

  const valor = parsePreco(preco)
  const unidadeFinal = unidade === OUTRA ? outra.trim() : unidade
  const ocupado = fase !== 'parado'

  function limpar(campo: CampoErro) {
    if (erros[campo]) setErros((e) => ({ ...e, [campo]: undefined }))
    setErroGeral('')
  }

  function validar(): Erros {
    const e: Erros = {}
    if (nome.trim().length < 2) e.nome = 'Escreva o nome do produto. Ex.: Bolo de pote de chocolate'
    if (preco.trim() === '') e.preco = 'Escreva o preço. Pode ser 8 ou 8,50.'
    else if (valor === null) e.preco = 'Esse preço não deu certo. Use só números e vírgula, como 8,50.'
    else if (valor <= 0) e.preco = 'O preço precisa ser maior que zero.'
    if (unidade === OUTRA && !outra.trim()) e.unidade = 'Escreva como você vende. Ex.: garrafa'
    return e
  }

  function focarPrimeiro(e: Erros) {
    const alvo = ORDEM.find(([c]) => e[c])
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
    if (Object.keys(e).length > 0) return focarPrimeiro(e)

    let fotoUrl = fotoAtual
    if (foto) {
      setFase('foto')
      try {
        fotoUrl = await prepararFoto(foto)
      } catch {
        setFase('parado')
        setErroGeral('Não deu para usar essa foto. Tente outra, ou tire a foto e salve sem ela.')
        return
      }
    }
    setFase('salvando')
    try {
      const p = await salvarProduto({
        id, nome, descricao: comDescricao ? descricao : '', preco: valor ?? 0, unidade: unidadeFinal, categoria, quantidade, foto_url: fotoUrl,
      })
      if (!id) apagarRascunho()
      toast({
        tipo: 'ok',
        texto: p.quantidade === 0 ? 'Produto salvo. Aparece como esgotado até você repor.' : 'Produto salvo. Já aparece na sua loja.',
      })
      navigate(voltar)
    } catch (err) {
      setFase('parado')
      const msg = mensagemDe(err)
      const codigo = err instanceof ErroApp ? err.codigo : ''
      if (codigo === 'nome' || codigo === 'preco' || codigo === 'quantidade') {
        const novo = { [codigo]: msg }
        setErros(novo)
        focarPrimeiro(novo)
      } else {
        setErroGeral(msg)
      }
    }
  }

  async function apagar() {
    if (!id || ocupado) return
    setFase('apagando')
    try {
      await excluirProduto(id)
      toast({ tipo: 'ok', texto: `“${original?.nome ?? nome}” saiu da sua loja.` })
      navigate(voltar)
    } catch (err) {
      setFase('parado')
      setErroGeral(mensagemDe(err))
    }
  }

  async function deixarEsgotado() {
    if (!original || ocupado) return
    setFase('salvando')
    try {
      await salvarProduto({ ...original, quantidade: 0 })
      toast({ tipo: 'ok', texto: `“${original.nome}” ficou como esgotado. Quando fizer mais, é só aumentar a quantidade.` })
      navigate(voltar)
    } catch (err) {
      setFase('parado')
      setErroGeral(mensagemDe(err))
    }
  }

  function comecarDoZero() {
    apagarRascunho()
    setNome('')
    setPreco('')
    setOutra('')
    setDescricao('')
    setComDescricao(false)
    setQuantidade(10)
    if (categoriaLoja) {
      setCategoria(categoriaLoja)
      setUnidade(unidadePadrao(categoriaLoja))
    }
    setErros({})
    setRestaurado(false)
    document.getElementById('nome')?.focus()
  }

  const textoBotao = fase === 'foto' ? 'Preparando a foto…' : fase === 'salvando' ? 'Salvando…' : id ? 'Salvar alterações' : 'Salvar produto'

  return (
    <section className="flex flex-col gap-6 entra">
      {cabecalho}
      {!id && !restaurado && (
        <p className="apoio -mt-3">Só nome, preço e quantidade são obrigatórios. Leva uns 2 minutos, e dá para mudar tudo depois.</p>
      )}
      {restaurado && (
        <Aviso tipo="info">
          <p>Guardamos o que você tinha escrito. É só continuar.</p>
          <button type="button" className="btn btn-sm btn-linha mt-2.5" onClick={comecarDoZero}>Começar do zero</button>
        </Aviso>
      )}

      <form onSubmit={salvar} noValidate className={`flex flex-col gap-5 ${ROLAGEM_SEGURA}`}>
        <div className="cartao flex flex-col gap-6 p-5">
          <CampoFoto
            id="foto-produto" rotulo="Foto" opcional textoBotao="Tirar foto do produto" camera
            convite="Com foto, o cliente vê o que está comprando. Pode pular e pôr depois."
            arquivo={foto} urlAtual={fotoAtual} aoEscolher={setFoto}
          />

          <Campo id="nome" rotulo="Nome do produto" exemplo="Ex.: Bolo de pote de chocolate" erro={erros.nome}>
            {(l) => (
              <input {...l} className="campo" maxLength={80} autoComplete="off" autoCapitalize="sentences" value={nome}
                onChange={(e) => { setNome(e.target.value); limpar('nome') }} />
            )}
          </Campo>

          {comDescricao ? (
            <Campo id="descricao" rotulo="Descrição" opcional exemplo="O que vem, tamanho ou peso. Ex.: Massa de chocolate e brigadeiro. 250 ml."
              ajuda={<span className="tabular">{descricao.length} de 300 letras</span>}>
              {(l) => (
                <textarea {...l} className="campo" maxLength={300} rows={3} value={descricao} onChange={(e) => setDescricao(e.target.value)} />
              )}
            </Campo>
          ) : (
            <button type="button" className="btn btn-fantasma btn-sm -mt-3 -ml-3 self-start text-marca" onClick={() => {
              setComDescricao(true)
              requestAnimationFrame(() => document.getElementById('descricao')?.focus())
            }}>
              <IconeMais tamanho={18} /> Adicionar descrição
            </button>
          )}
        </div>

        <div className="cartao flex flex-col gap-6 p-5">
          <Campo id="preco" rotulo="Preço" erro={erros.preco} exemplo="Pode escrever 8 ou 8,50">
            {(l) => (
              <div className="relative">
                <span aria-hidden="true" className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[1.0625rem] font-extrabold text-suave">R$</span>
                <input {...l} className="campo tabular pl-12 text-[1.25rem] font-extrabold" inputMode="decimal" autoComplete="off" placeholder="0,00" value={preco}
                  onChange={(e) => { setPreco(e.target.value.replace(/[^\d.,]/g, '')); limpar('preco') }}
                  onBlur={() => { if (valor !== null && valor > 0) setPreco(precoParaCampo(valor)) }} />
                {unidadeFinal && (
                  <span aria-hidden="true" className="pointer-events-none absolute top-1/2 right-4 max-w-[45%] -translate-y-1/2 truncate font-semibold text-suave">por {unidadeFinal}</span>
                )}
              </div>
            )}
          </Campo>

          <EscolhaUnidade
            escolha={unidade} outra={outra} erroOutra={erros.unidade}
            aoEscolher={(u) => {
              setUnidade(u)
              limpar('unidade')
              if (u === OUTRA) requestAnimationFrame(() => document.getElementById('unidade-outra')?.focus())
            }}
            aoMudarOutra={(t) => { setOutra(t); limpar('unidade') }}
          />

          <hr className="divisor" />

          <Campo id="quantidade" rotulo="Quantos tem para vender agora?" erro={erros.quantidade}
            ajuda={quantidade === 0 ? 'Com 0, o produto aparece como esgotado.' : 'Quando você aceita um pedido, o app desconta sozinho.'}>
            {(l) => <CampoQuantidade ligacao={l} valor={quantidade} unidade={unidadeFinal || 'un'} aoMudar={(n) => { setQuantidade(n); limpar('quantidade') }} />}
          </Campo>

          <div role="group" aria-labelledby="rotulo-categoria" className="flex flex-col">
            <span id="rotulo-categoria" className="rotulo">Categoria</span>
            <div className="flex flex-wrap gap-2">
              {CATEGORIAS.map((c) => (
                <button key={c} type="button" className="chip" aria-pressed={categoria === c} onClick={() => setCategoria(c)}>{c}</button>
              ))}
            </div>
            {categoriaLoja && categoria === categoriaLoja && <p className="ajuda">Já marcamos a categoria da sua loja.</p>}
          </div>
        </div>

        <PreviaProduto
          nome={nome} preco={valor !== null && valor > 0 ? valor : null} unidade={unidadeFinal} quantidade={quantidade}
          descricao={comDescricao ? descricao : ''} fotoUrl={fotoPrevia ?? fotoAtual} dono={dono}
        />

        <BarraSalvar>
          {erroGeral && <Aviso tipo="erro">{erroGeral}</Aviso>}
          <button type="submit" data-testid="salvar-produto" className="btn btn-marca w-full" disabled={ocupado}>
            {textoBotao}
          </button>
          <p className="sr-only" aria-live="polite">{ocupado ? textoBotao : ''}</p>
        </BarraSalvar>
      </form>

      {id && original && (
        confirmaApagar ? (
          <div ref={refApagar} role="group" aria-labelledby="titulo-apagar" className="cartao flex flex-col gap-4 p-5 entra">
            <div className="flex flex-col gap-2">
              <p id="titulo-apagar" className="titulo-cartao">Apagar “{original.nome}”?</p>
              <p className="text-[.9375rem] leading-relaxed text-suave">
                Ele sai da sua loja e da busca agora, e a foto e a descrição se perdem. Os pedidos que já foram feitos continuam no seu histórico.
              </p>
              {original.quantidade > 0 || quantidade > 0 ? (
                <p className="text-[.9375rem] leading-relaxed text-tinta">
                  <strong>Só acabou por hoje?</strong> Deixe como esgotado: ele continua na loja e volta quando você repor.
                </p>
              ) : null}
            </div>
            <div className="flex flex-col gap-2.5">
              {original.quantidade > 0 && (
                <button type="button" className="btn btn-linha w-full" disabled={ocupado} onClick={deixarEsgotado}>Deixar como esgotado</button>
              )}
              <button type="button" className="btn w-full bg-ruim text-white" disabled={ocupado} onClick={apagar}>
                <IconeLixeira tamanho={20} /> {fase === 'apagando' ? 'Apagando…' : 'Sim, apagar produto'}
              </button>
              <button type="button" className="btn btn-fantasma w-full" disabled={ocupado} onClick={() => setConfirmaApagar(false)}>Não, manter</button>
            </div>
          </div>
        ) : (
          <button type="button" className="btn btn-perigo mt-4 self-center" onClick={() => setConfirmaApagar(true)}>
            <IconeLixeira tamanho={20} /> Apagar produto
          </button>
        )
      )}
    </section>
  )
}
