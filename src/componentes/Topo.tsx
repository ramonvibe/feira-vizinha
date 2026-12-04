import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useSessao } from '../lib/sessao'
import { ESCALAS, aplicarNivel, lerNivel } from '../lib/escala'

export default function Topo() {
  const { user, perfil } = useSessao()
  const navigate = useNavigate()
  const [nivel, setNivel] = useState(lerNivel)

  useEffect(() => {
    aplicarNivel(nivel)
  }, [nivel])

  async function sair() {
    await supabase.auth.signOut()
    navigate('/entrar')
  }

  return (
    <header className="vidro-fixo sticky top-0 z-20">
      <div className="mx-auto flex max-w-xl flex-wrap items-center gap-1.5 px-3 py-2">
        <Link to="/" className="mr-auto text-lg font-extrabold tracking-tight text-marinho">
          Feira Vizinha
        </Link>
        {perfil?.papel === 'cliente' && (
          <Link to="/meus-pedidos" aria-label="Meus pedidos" className="btn btn-vidro min-h-12 px-3">
            Pedidos
          </Link>
        )}
        <button
          type="button"
          aria-label="Aumentar letra"
          className="btn btn-vidro min-h-12 px-3"
          onClick={() => setNivel((n) => (n + 1) % ESCALAS.length)}
        >
          A+
        </button>
        {user ? (
          <button type="button" className="btn btn-vidro min-h-12 px-3" onClick={sair}>
            Sair
          </button>
        ) : (
          <Link to="/entrar" className="btn btn-principal min-h-12 px-3">
            Entrar
          </Link>
        )}
      </div>
    </header>
  )
}
