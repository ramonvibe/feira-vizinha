import { useState, type FormEvent, type ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { cadastrar, entrar, entrarComo, ErroApp, listarBairros, mensagemDe } from '../dados/api'
import { useDados } from '../lib/dados'
import { rotaInicial, useSessao } from '../lib/sessao'
import type { Papel } from '../lib/tipos'
import { Aviso, useToast } from '../componentes/ui'
import { IconeCheck } from '../componentes/icones'
import { Logo, NomeMarca } from '../componentes/Marca'
import { EscolherPapel } from '../componentes/conta/entrar-papel'
import { ContasDemo } from '../componentes/conta/entrar-demo'

type Aba = 'entrar' | 'criar'
type CampoNome = 'nome' | 'email' | 'senha' | 'bairro'
type Erros = Partial<Record<CampoNome | 'geral', string>>

const EMAIL_OK = /^[^@\s]+@[^@\s]+\.[^@\s]+$/
const ORDEM: CampoNome[] = ['nome', 'email', 'senha', 'bairro']

// Erros da api que pertencem a um campo (o resto vira aviso geral).
const CAMPO_DO_CODIGO: Record<string, CampoNome> = { email: 'email', existe: 'email', senha: 'senha', nome: 'nome' }

function Campo({ id, rotulo, erro, ajuda, depois, children }: { id: string; rotulo: string; erro?: string; ajuda?: ReactNode; depois?: ReactNode; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="rotulo">{rotulo}</label>
      {children}
      {erro ? (
        <p id={`${id}-ajuda`} className="ajuda font-semibold text-ruim">{erro}</p>
      ) : ajuda ? (
        <div id={`${id}-ajuda`} className="ajuda">{ajuda}</div>
      ) : null}
      {depois}
    </div>
  )
}

export default function Entrar() {
  const { perfil, temLoja } = useSessao()
  const local = useLocation()
  const toast = useToast()
  const de = (local.state as { de?: string } | null)?.de
  // Para onde ir depois de entrar quando não é o padrão (vendedor recém-cadastrado vai montar a loja).
  const [destino, setDestino] = useState<string | null>(null)

  const [aba, setAba] = useState<Aba>('entrar')
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [verSenha, setVerSenha] = useState(false)
  const [papel, setPapel] = useState<Papel>('cliente')
  const [bairro, setBairro] = useState('')
  const [erros, setErros] = useState<Erros>({})
  const [enviando, setEnviando] = useState(false)
  const [jaExiste, setJaExiste] = useState(false)
  const bairros = useDados(() => listarBairros(), [])

  // Logado (agora ou antes): segue para onde ia, ou para a tela inicial do papel.
  if (perfil) {
    const voltar = de && de !== '/entrar' ? de : null
    return <Navigate to={destino ?? voltar ?? rotaInicial(perfil, temLoja)} replace />
  }

  const criando = aba === 'criar'

  function trocarAba(a: Aba) {
    setAba(a)
    setErros({})
    setJaExiste(false)
  }

  function focarPrimeiroErro(e: Erros) {
    const campo = ORDEM.find((c) => e[c])
    if (campo) requestAnimationFrame(() => document.getElementById(campo)?.focus())
  }

  function validar(): Erros {
    const e: Erros = {}
    if (criando && nome.trim().length < 2) e.nome = 'Escreva seu nome, como os vizinhos te chamam.'
    if (!email.trim()) e.email = 'Escreva seu e-mail.'
    else if (!EMAIL_OK.test(email.trim())) e.email = 'Falta algo no e-mail. Exemplo: maria@gmail.com'
    if (!senha) e.senha = 'Escreva sua senha.'
    else if (criando && senha.length < 6) e.senha = `A senha tem ${senha.length} ${senha.length === 1 ? 'caractere' : 'caracteres'}. Use pelo menos 6.`
    if (criando && !bairro) e.bairro = 'Escolha seu bairro na lista.'
    return e
  }

  async function enviar(ev: FormEvent) {
    ev.preventDefault()
    const e = validar()
    setErros(e)
    if (Object.keys(e).length) return focarPrimeiroErro(e)
    setEnviando(true)
    try {
      if (criando) {
        // Vendedor novo ainda não tem loja: o primeiro passo é montá-la.
        setDestino(papel === 'vendedor' ? '/loja' : null)
        const p = await cadastrar({ nome, email, senha, papel, bairro: bairro || null })
        toast({ tipo: 'ok', texto: papel === 'vendedor' ? `Conta criada, ${p.nome.split(' ')[0]}. Agora monte sua loja.` : `Conta criada. Que bom ter você aqui, ${p.nome.split(' ')[0]}.` })
      } else {
        await entrar(email, senha) // a sessão muda e o <Navigate> acima leva para "de" ou para rotaInicial
      }
    } catch (erro) {
      setDestino(null)
      const codigo = erro instanceof ErroApp ? erro.codigo : ''
      const campo = CAMPO_DO_CODIGO[codigo]
      setJaExiste(codigo === 'existe')
      const novo: Erros = campo ? { [campo]: mensagemDe(erro) } : { geral: mensagemDe(erro) }
      setErros(novo)
      focarPrimeiroErro(novo)
      setEnviando(false)
    }
  }

  function entrarDemo(apelido: 'ana' | 'marta') {
    const p = entrarComo(apelido)
    if (!p) toast({ tipo: 'erro', texto: 'Essa conta de demonstração sumiu. Recomece a demonstração.' })
  }

  const descrever = (c: CampoNome) => `${c}-ajuda`
  const invalido = (c: CampoNome) => (erros[c] ? true : undefined)
  const senhaBoa = senha.length >= 6

  return (
    <section className="entra flex flex-col gap-7">
      <header className="flex flex-col items-start gap-4 pt-2">
        <Logo tamanho={60} />
        <div className="flex flex-col gap-3">
          <h1 className="text-[2.75rem] leading-[.9]">
            <NomeMarca />
          </h1>
          <p className="text-lg leading-snug font-semibold text-tinta">A feira do bairro, agora no celular.</p>
          <p className="apoio">Compre de quem mora perto e pague direto a quem faz, por Pix ou dinheiro.</p>
        </div>
      </header>

      <div className="flex flex-col gap-4">
        <div role="tablist" aria-label="Entrar ou criar conta" className="grid grid-cols-2 gap-1 rounded-full bg-papel-2 p-1">
          {(
            [
              ['entrar', 'Entrar'],
              ['criar', 'Criar conta'],
            ] as const
          ).map(([valor, texto]) => {
            const ativa = aba === valor
            return (
              <button
                key={valor}
                id={`aba-${valor}`}
                type="button"
                role="tab"
                aria-selected={ativa}
                aria-controls="painel-conta"
                tabIndex={ativa ? 0 : -1}
                onClick={() => trocarAba(valor)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
                    const outra: Aba = valor === 'entrar' ? 'criar' : 'entrar'
                    trocarAba(outra)
                    document.getElementById(`aba-${outra}`)?.focus()
                  }
                }}
                className={`min-h-12 rounded-full text-base font-extrabold transition-[background-color,color,box-shadow] duration-200 ${
                  ativa ? 'bg-superficie text-tinta shadow-[0_6px_16px_-8px_rgb(23_32_51/45%)]' : 'text-suave'
                }`}
              >
                {texto}
              </button>
            )
          })}
        </div>

        <form id="painel-conta" role="tabpanel" aria-labelledby={`aba-${aba}`} noValidate onSubmit={enviar} className="cartao flex flex-col gap-5 p-5">
          {criando && (
            <Campo id="nome" rotulo="Seu nome" erro={erros.nome}>
              <input id="nome" className="campo" autoComplete="name" placeholder="Ex.: Maria da Silva" value={nome}
                onChange={(e) => setNome(e.target.value)} aria-invalid={invalido('nome')} aria-describedby={erros.nome ? descrever('nome') : undefined} />
            </Campo>
          )}

          <Campo id="email" rotulo="E-mail" erro={erros.email} depois={jaExiste && criando && (
            <button type="button" className="btn btn-linha btn-sm mt-3" onClick={() => trocarAba('entrar')}>Entrar com este e-mail</button>
          )}>
            <input id="email" type="email" inputMode="email" className="campo" autoComplete="email" autoCapitalize="none" spellCheck={false}
              placeholder="voce@exemplo.com" value={email} onChange={(e) => setEmail(e.target.value)}
              aria-invalid={invalido('email')} aria-describedby={erros.email ? descrever('email') : undefined} />
          </Campo>

          <Campo
            id="senha"
            rotulo="Senha"
            erro={erros.senha}
            ajuda={criando ? (
              <span className={`inline-flex items-center gap-1.5 ${senhaBoa ? 'font-semibold text-bom' : ''}`}>
                {senhaBoa && <IconeCheck tamanho={16} />}
                {senhaBoa ? 'Tamanho bom.' : 'Use 6 ou mais caracteres.'}
              </span>
            ) : undefined}
          >
            <div className="relative">
              <input id="senha" type={verSenha ? 'text' : 'password'} className="campo pr-28" autoComplete={criando ? 'new-password' : 'current-password'}
                value={senha} onChange={(e) => setSenha(e.target.value)} aria-invalid={invalido('senha')}
                aria-describedby={erros.senha || criando ? descrever('senha') : undefined} />
              <button type="button" className="btn btn-fantasma btn-sm absolute top-1/2 right-1 -translate-y-1/2 text-suave" aria-controls="senha"
                aria-label={verSenha ? 'Esconder senha' : 'Mostrar senha'} onClick={() => setVerSenha((v) => !v)}>
                {verSenha ? 'Esconder' : 'Mostrar'}
              </button>
            </div>
          </Campo>

          {criando && (
            <>
              <EscolherPapel valor={papel} aoMudar={setPapel} />
              <Campo id="bairro" rotulo="Seu bairro" erro={erros.bairro} ajuda="Para mostrar quem vende perto de você.">
                <select id="bairro" className="campo" value={bairro} onChange={(e) => setBairro(e.target.value)} disabled={bairros.carregando}
                  aria-invalid={invalido('bairro')} aria-describedby={descrever('bairro')}>
                  <option value="">{bairros.carregando ? 'Carregando bairros…' : 'Escolha na lista'}</option>
                  {bairros.dados?.map((b) => <option key={b.nome} value={b.nome}>{b.nome}</option>)}
                </select>
              </Campo>
            </>
          )}

          {erros.geral && <Aviso tipo="erro">{erros.geral}</Aviso>}

          <button type="submit" className="btn btn-marca w-full" disabled={enviando}>
            {enviando ? (criando ? 'Criando sua conta…' : 'Entrando…') : criando ? 'Criar conta' : 'Entrar'}
          </button>
          {criando && <p className="-mt-2 text-center text-sm text-suave">Grátis para comprar e para vender. Sem taxa por pedido.</p>}
        </form>
      </div>

      <ContasDemo aoEntrar={entrarDemo} />
    </section>
  )
}
