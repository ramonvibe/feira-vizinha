import { useEffect, useState, type ReactNode } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { contarNaoLidas } from '../dados/api'
import { useAoVivo } from '../lib/dados'
import { ESCALAS, aplicarNivel, lerNivel } from '../lib/escala'
import { totalSacola, useSacola } from '../lib/sacola'
import { useSessao } from '../lib/sessao'
import { IconeCaixa, IconeCasa, IconeCoracao, IconeGrafico, IconeLetra, IconeLoja, IconeRecibo, IconeSacola, IconeSino, IconeUsuario } from './icones'
import { Logo, NomeMarca } from './Marca'
import { ler } from '../dados/banco'
import { usuarioId } from '../dados/sessao'

/** Barra de cima: marca, notificações e "letra maior" (RNF04). Vidro porque o conteúdo rola por baixo. */
export function Topo() {
  const { perfil } = useSessao()
  const naoLidas = useAoVivo(() => (perfil ? contarNaoLidas() : 0))
  const [nivel, setNivel] = useState(lerNivel)
  useEffect(() => {
    if (lerNivel() !== nivel) aplicarNivel(nivel)
  }, [nivel])
  // Outra tela (Conta) pode mudar o tamanho da letra: acompanha.
  useEffect(() => {
    const ouvir = (e: Event) => setNivel((e as CustomEvent<number>).detail)
    window.addEventListener('fv:escala', ouvir)
    return () => window.removeEventListener('fv:escala', ouvir)
  }, [])

  return (
    <header className="vidro sticky top-0 z-30">
      <div className="flex h-16 items-center gap-2 px-4">
        <Link to="/" className="mr-auto flex items-center gap-2.5" aria-label="Feira Vizinha, início">
          <Logo tamanho={34} />
          <NomeMarca className="text-[1.15rem]" />
        </Link>
        <button type="button" className="btn btn-fantasma btn-icone" aria-label={`Letra maior (nível ${nivel + 1} de ${ESCALAS.length})`} onClick={() => aplicarNivel((nivel + 1) % ESCALAS.length)}>
          <IconeLetra tamanho={22} />
        </button>
        {perfil ? (
          <Link to="/notificacoes" className="btn btn-fantasma btn-icone relative" aria-label={naoLidas ? `Avisos, ${naoLidas} novos` : 'Avisos'}>
            <IconeSino tamanho={22} />
            {naoLidas > 0 && (
              <span className="tabular absolute top-1 right-1 grid h-5 min-w-5 place-items-center rounded-full bg-marca px-1 text-[.6875rem] font-black text-white ring-2 ring-papel">{naoLidas}</span>
            )}
          </Link>
        ) : (
          <Link to="/entrar" className="btn btn-escuro btn-sm">Entrar</Link>
        )}
      </div>
    </header>
  )
}

function Aba({ para, rotulo, icone, selo, fim = false }: { para: string; rotulo: string; icone: ReactNode; selo?: number; fim?: boolean }) {
  return (
    <NavLink to={para} end={fim} className={({ isActive }) => `relative flex min-h-14 flex-1 flex-col items-center justify-center gap-1 rounded-2xl text-[.75rem] font-bold transition-colors ${isActive ? 'text-marca' : 'text-suave'}`}>
      {({ isActive }) => (
        <>
          <span className={`grid h-8 w-14 place-items-center rounded-full transition-colors ${isActive ? 'bg-marca-suave' : ''}`}>{icone}</span>
          <span>{rotulo}</span>
          {selo ? <span className="tabular absolute top-0.5 left-1/2 ml-2 grid h-5 min-w-5 place-items-center rounded-full bg-marca px-1 text-[.6875rem] font-black text-white ring-2 ring-superficie">{selo}</span> : null}
        </>
      )}
    </NavLink>
  )
}

/** Abas no pé da tela, na zona do polegar. Muda conforme o papel. */
export function BarraAbas() {
  const { perfil } = useSessao()
  const sacola = useSacola()
  const { itens } = totalSacola(sacola)
  const contagem = useAoVivo(() => {
    const id = usuarioId()
    const e = ler()
    if (perfil?.papel === 'vendedor') return e.pedidos.filter((p) => p.vendedor_id === id && p.status === 'recebido').length
    return e.pedidos.filter((p) => p.cliente_id === id && ['recebido', 'aceito', 'pronto'].includes(p.status)).length
  })
  const t = 22
  return (
    <nav aria-label="Navegação principal" className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-[30rem] border-t border-linha bg-superficie/95 px-2 pt-1.5 pb-[max(.5rem,env(safe-area-inset-bottom))] backdrop-blur-md">
      <div className="flex gap-1">
        {perfil?.papel === 'vendedor' ? (
          <>
            <Aba para="/painel" fim rotulo="Hoje" icone={<IconeGrafico tamanho={t} />} />
            <Aba para="/painel/pedidos" rotulo="Pedidos" icone={<IconeRecibo tamanho={t} />} selo={contagem} />
            <Aba para="/painel/estoque" rotulo="Estoque" icone={<IconeCaixa tamanho={t} />} />
            <Aba para="/loja" rotulo="Loja" icone={<IconeLoja tamanho={t} />} />
            <Aba para="/conta" rotulo="Conta" icone={<IconeUsuario tamanho={t} />} />
          </>
        ) : (
          <>
            <Aba para="/" fim rotulo="Início" icone={<IconeCasa tamanho={t} />} />
            <Aba para="/pedidos" rotulo="Pedidos" icone={<IconeRecibo tamanho={t} />} selo={perfil ? contagem : 0} />
            <Aba para="/sacola" rotulo="Sacola" icone={<IconeSacola tamanho={t} />} selo={itens} />
            <Aba para="/favoritos" rotulo="Favoritos" icone={<IconeCoracao tamanho={t} />} />
            <Aba para={perfil ? '/conta' : '/entrar'} rotulo={perfil ? 'Conta' : 'Entrar'} icone={<IconeUsuario tamanho={t} />} />
          </>
        )}
      </div>
    </nav>
  )
}
