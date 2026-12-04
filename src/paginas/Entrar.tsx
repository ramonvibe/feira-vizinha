import { useState, type FormEvent } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { rotaInicial, useSessao } from '../lib/sessao'
import { traduzirErro } from '../lib/erros'
import type { Papel } from '../lib/tipos'
import { Aviso } from '../componentes/Estados'

type Aba = 'entrar' | 'criar'

export default function Entrar() {
  const { user, perfil, temLoja } = useSessao()
  const local = useLocation()
  const origem = (local.state as { from?: string } | null)?.from

  const [aba, setAba] = useState<Aba>('entrar')
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [papel, setPapel] = useState<Papel | ''>('')
  const [erro, setErro] = useState('')
  const [info, setInfo] = useState('')
  const [enviando, setEnviando] = useState(false)

  if (user && perfil) return <Navigate to={origem ?? rotaInicial(perfil, temLoja)} replace />

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setErro('')
    setInfo('')
    setEnviando(true)
    if (aba === 'entrar') {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: senha })
      if (error) setErro(traduzirErro(error))
    } else {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password: senha,
        options: { data: { nome: nome.trim(), papel } },
      })
      if (error) setErro(traduzirErro(error))
      else if (!data.session) setInfo('Conta criada! Abra o link que enviamos para o seu e-mail e depois entre.')
    }
    setEnviando(false)
  }

  return (
    <section className="flex flex-col gap-5">
      <h1 className="text-3xl font-extrabold text-marinho">{aba === 'entrar' ? 'Entrar' : 'Criar conta'}</h1>

      <div role="group" aria-label="Escolha entre entrar ou criar conta" className="flex gap-2">
        <button type="button" className="chip flex-1" aria-pressed={aba === 'entrar'} onClick={() => setAba('entrar')}>
          Entrar
        </button>
        <button type="button" className="chip flex-1" aria-pressed={aba === 'criar'} onClick={() => setAba('criar')}>
          Criar conta
        </button>
      </div>

      <form onSubmit={enviar} className="vidro flex flex-col gap-4 p-5">
        {aba === 'criar' && (
          <div>
            <label htmlFor="nome" className="rotulo">Seu nome</label>
            <input id="nome" className="campo" autoComplete="name" required value={nome} onChange={(e) => setNome(e.target.value)} />
          </div>
        )}
        <div>
          <label htmlFor="email" className="rotulo">E-mail</label>
          <input id="email" type="email" className="campo" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <label htmlFor="senha" className="rotulo">Senha</label>
          <input
            id="senha"
            type="password"
            className="campo"
            required
            minLength={6}
            autoComplete={aba === 'entrar' ? 'current-password' : 'new-password'}
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
          />
        </div>

        {aba === 'criar' && (
          <fieldset className="flex flex-col gap-2">
            <legend className="rotulo">O que você quer fazer?</legend>
            {(
              [
                ['cliente', 'Quero comprar'],
                ['vendedor', 'Quero vender'],
              ] as const
            ).map(([valor, texto]) => (
              <label
                key={valor}
                className="btn btn-vidro w-full has-[:checked]:bg-marinho has-[:checked]:text-white has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-3 has-[:focus-visible]:outline-marinho"
                style={papel === valor ? { background: 'var(--color-marinho)', color: '#fff' } : undefined}
              >
                <input
                  type="radio"
                  name="papel"
                  value={valor}
                  required
                  className="sr-only"
                  checked={papel === valor}
                  onChange={() => setPapel(valor)}
                />
                {texto}
              </label>
            ))}
          </fieldset>
        )}

        <Aviso tipo="erro">{erro}</Aviso>
        <Aviso tipo="ok">{info}</Aviso>

        <button type="submit" className="btn btn-destaque w-full" disabled={enviando}>
          {enviando ? 'Aguarde…' : aba === 'entrar' ? 'Entrar' : 'Criar conta'}
        </button>
      </form>

      <div className="vidro p-4 text-suave">
        <p className="font-semibold text-marinho">Contas de teste (senha feira123)</p>
        <p>
          Cliente: <span className="font-semibold">ana@feira.test</span>
        </p>
        <p>
          Vendedora: <span className="font-semibold">julia@feira.test</span>
        </p>
      </div>
    </section>
  )
}
