import { useEffect, useState, type FormEvent } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useSessao } from '../lib/sessao'
import { enviarFoto } from '../lib/foto'
import { parsePreco, precoParaCampo } from '../lib/formato'
import { traduzirErro } from '../lib/erros'
import { CATEGORIAS, type Categoria, type Produto } from '../lib/tipos'
import { Aviso, Carregando } from '../componentes/Estados'
import CampoFoto from '../componentes/CampoFoto'
import { IconeMais, IconeMenos } from '../componentes/icones'

const MAX_ESTOQUE = 999

// Uma tela só para cadastrar e editar (RNF02: cadastro em até 2 minutos).
export default function ProdutoForm() {
  const { id } = useParams() // sem id = /produto/novo
  const { user } = useSessao()
  const navigate = useNavigate()

  const [pronto, setPronto] = useState(false)
  const [fora, setFora] = useState(false)
  const [nome, setNome] = useState('')
  const [preco, setPreco] = useState('')
  const [categoria, setCategoria] = useState<Categoria | ''>('')
  const [quantidade, setQuantidade] = useState(1)
  const [fotoAtual, setFotoAtual] = useState<string | null>(null)
  const [foto, setFoto] = useState<File | null>(null)
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [confirmaApagar, setConfirmaApagar] = useState(false)

  const uid = user?.id
  useEffect(() => {
    if (!uid) return
    let ativo = true
    void Promise.all([
      supabase.from('vendedores').select('categoria').eq('id', uid).maybeSingle(),
      id ? supabase.from('produtos').select('*').eq('id', id).maybeSingle() : Promise.resolve(null),
    ]).then(([v, p]) => {
      if (!ativo) return
      if (id) {
        const prod = p?.data as Produto | null | undefined
        if (!prod || prod.vendedor_id !== uid) return setFora(true)
        setNome(prod.nome)
        setPreco(precoParaCampo(Number(prod.preco)))
        setCategoria(prod.categoria)
        setQuantidade(prod.quantidade)
        setFotoAtual(prod.foto_url)
      } else {
        const loja = v.data as { categoria: Categoria } | null
        if (loja) setCategoria(loja.categoria) // pré-selecionada com a da loja
      }
      setPronto(true)
    })
    return () => {
      ativo = false
    }
  }, [uid, id])

  if (fora) return <Navigate to="/painel" replace />
  if (!pronto) return <Carregando />

  async function salvar(e: FormEvent) {
    e.preventDefault()
    setErro('')
    const nomeLimpo = nome.trim()
    const valor = parsePreco(preco)
    if (nomeLimpo.length < 2) return setErro('Escreva o nome do produto (pelo menos 2 letras).')
    if (valor === null) return setErro('O preço não está certo. Escreva só números, por exemplo 8,00.')
    if (!categoria) return setErro('Escolha a categoria.')
    if (!uid) return

    setSalvando(true)
    try {
      const fotoUrl = foto ? await enviarFoto(foto, uid) : fotoAtual
      const dados = { nome: nomeLimpo, preco: valor, categoria, quantidade, foto_url: fotoUrl }
      const r = id
        ? await supabase.from('produtos').update(dados).eq('id', id)
        : await supabase.from('produtos').insert({ ...dados, vendedor_id: uid })
      if (r.error) throw r.error
      navigate('/painel')
    } catch (err) {
      setErro(traduzirErro(err))
      setSalvando(false)
    }
  }

  async function apagar() {
    if (!id) return
    setSalvando(true)
    const { error } = await supabase.from('produtos').delete().eq('id', id)
    if (error) {
      setErro(traduzirErro(error))
      setSalvando(false)
      return
    }
    navigate('/painel')
  }

  return (
    <form onSubmit={salvar} className="flex flex-col gap-5">
      <h1 className="text-3xl font-extrabold text-marinho">{id ? 'Editar produto' : 'Cadastrar produto'}</h1>

      <div className="vidro flex flex-col gap-4 p-5">
        <CampoFoto id="foto-produto" rotulo="Foto do produto" textoBotao="Tirar foto" arquivo={foto} urlAtual={fotoAtual} aoEscolher={setFoto} camera />

        <div>
          <label htmlFor="nome" className="rotulo">Nome do produto</label>
          <input id="nome" className="campo" required maxLength={80} value={nome} onChange={(e) => setNome(e.target.value)} />
        </div>

        <div>
          <label htmlFor="preco" className="rotulo">Preço (R$)</label>
          <input id="preco" className="campo tabular" inputMode="decimal" placeholder="8,00" required value={preco} onChange={(e) => setPreco(e.target.value)} />
        </div>

        <div role="group" aria-labelledby="rotulo-cat">
          <span id="rotulo-cat" className="rotulo">Categoria</span>
          <div className="flex flex-wrap gap-2">
            {CATEGORIAS.map((c) => (
              <button key={c} type="button" className="chip min-h-12 px-5" aria-pressed={categoria === c} onClick={() => setCategoria(c)}>
                {c}
              </button>
            ))}
          </div>
        </div>

        <div role="group" aria-labelledby="rotulo-qtd">
          <span id="rotulo-qtd" className="rotulo">Quantidade disponível</span>
          <div className="flex items-center justify-center gap-5">
            <button type="button" aria-label="Diminuir quantidade" className="btn btn-vidro h-14 w-14 px-0" disabled={quantidade <= 0} onClick={() => setQuantidade((q) => Math.max(0, q - 1))}>
              <IconeMenos />
            </button>
            {/* dá para tocar no +/− ou digitar direto (50 unidades não devem custar 49 toques) */}
            <input
              id="quantidade" aria-label="Quantidade disponível" inputMode="numeric" pattern="[0-9]*"
              className="campo tabular w-24 text-center text-3xl font-extrabold text-marinho"
              value={quantidade}
              onChange={(e) => setQuantidade(Math.min(MAX_ESTOQUE, Number(e.target.value.replace(/\D/g, '')) || 0))}
            />
            <button type="button" aria-label="Aumentar quantidade" className="btn btn-vidro h-14 w-14 px-0" disabled={quantidade >= MAX_ESTOQUE} onClick={() => setQuantidade((q) => Math.min(MAX_ESTOQUE, q + 1))}>
              <IconeMais />
            </button>
          </div>
        </div>
      </div>

      <Aviso tipo="erro">{erro}</Aviso>

      <button type="submit" data-testid="salvar-produto" className="btn btn-destaque w-full" disabled={salvando}>
        {salvando ? 'Salvando…' : 'Salvar produto'}
      </button>

      {id &&
        (confirmaApagar ? (
          <div role="group" aria-label="Confirmar exclusão" className="vidro flex flex-col gap-3 p-5">
            <p className="text-lg font-bold text-ruim">Apagar esse produto de vez?</p>
            <button type="button" className="btn btn-principal w-full" disabled={salvando} onClick={apagar}>
              Sim, apagar produto
            </button>
            <button type="button" className="btn btn-vidro w-full" onClick={() => setConfirmaApagar(false)}>
              Não, manter produto
            </button>
          </div>
        ) : (
          <button type="button" className="btn btn-vidro w-full text-ruim" onClick={() => setConfirmaApagar(true)}>
            Apagar produto
          </button>
        ))}
    </form>
  )
}
