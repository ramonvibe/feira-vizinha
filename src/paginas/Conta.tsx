import { useEffect, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { sair } from '../dados/api'
import { ler } from '../dados/banco'
import { useAoVivo } from '../lib/dados'
import { ESCALAS, aplicarNivel, lerNivel } from '../lib/escala'
import { iniciais, plural } from '../lib/formato'
import { useSessao } from '../lib/sessao'
import type { Perfil } from '../lib/tipos'
import { useToast } from '../componentes/ui'
import { IconeAvancar, IconeCaixa, IconeCheck, IconeCoracao, IconeEscudo, IconeGrafico, IconeLoja, IconePino, IconePlay, IconeRecibo, IconeSair } from '../componentes/icones'
import { Logo } from '../componentes/Marca'

const VERSAO = '1.1.0'
const NIVEIS = ['Normal', 'Grande', 'Maior'] as const

// ---------- preferências guardadas no aparelho ----------

type ChavePref = 'pedidos' | 'novidades'
// Padrão conservador: só avisa do que é seu (pedido e status). Novidade do bairro só se a pessoa pedir.
const PADRAO: Record<ChavePref, boolean> = { pedidos: true, novidades: false }

function lerPref(chave: ChavePref): boolean {
  try {
    const v = localStorage.getItem(`fv:pref:${chave}`)
    return v === null ? PADRAO[chave] : v === '1'
  } catch {
    return PADRAO[chave]
  }
}

function gravarPref(chave: ChavePref, valor: boolean) {
  try {
    localStorage.setItem(`fv:pref:${chave}`, valor ? '1' : '0')
  } catch {
    /* sem armazenamento: vale só nesta visita */
  }
}

// ---------- peças ----------

function Bloco({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3" aria-label={titulo}>
      <h2 className="sobretitulo px-1">{titulo}</h2>
      {children}
    </section>
  )
}

function Atalho({ para, icone, titulo, texto }: { para: string; icone: ReactNode; titulo: string; texto: string }) {
  return (
    <Link to={para} className="flex min-h-[4.5rem] items-center gap-4 px-4 py-3 transition-colors hover:bg-papel-2/60 active:bg-papel-2">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-marca-suave text-marca-escuro">{icone}</span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="titulo-cartao">{titulo}</span>
        <span className="text-sm leading-snug text-suave">{texto}</span>
      </span>
      <span className="text-fraco"><IconeAvancar tamanho={20} /></span>
    </Link>
  )
}

function Interruptor({ id, titulo, texto, ligado, aoMudar }: { id: string; titulo: string; texto: string; ligado: boolean; aoMudar: (v: boolean) => void }) {
  return (
    <div className="flex items-center gap-4 px-4 py-4">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span id={`${id}-titulo`} className="font-extrabold tracking-[-.01em] text-tinta">{titulo}</span>
        <span id={`${id}-texto`} className="text-sm leading-snug text-suave">{texto}</span>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={ligado}
        aria-labelledby={`${id}-titulo`}
        aria-describedby={`${id}-texto`}
        onClick={() => aoMudar(!ligado)}
        className={`relative inline-flex h-11 w-[4.25rem] shrink-0 items-center rounded-full p-1 transition-colors duration-200 ${ligado ? 'bg-marca' : 'bg-papel-3'}`}
      >
        <span
          aria-hidden="true"
          className={`relative grid h-8 w-8 place-items-center rounded-full bg-superficie text-marca shadow-[0_2px_6px_rgb(23_32_51/30%)] transition-transform duration-200 ease-[var(--ease-saida)] ${ligado ? 'translate-x-[1.5rem]' : ''}`}
        >
          {ligado && <IconeCheck tamanho={16} />}
        </span>
      </button>
    </div>
  )
}

function TamanhoLetra() {
  const [nivel, setNivel] = useState(lerNivel)
  useEffect(() => aplicarNivel(nivel), [nivel])
  return (
    <div className="flex flex-col gap-3 px-4 py-4">
      <div className="flex flex-col gap-0.5">
        <span id="rotulo-letra" className="font-extrabold tracking-[-.01em] text-tinta">Tamanho da letra</span>
        <span className="text-sm leading-snug text-suave">Vale para o app inteiro, só neste aparelho.</span>
      </div>
      <div role="radiogroup" aria-labelledby="rotulo-letra" className="grid grid-cols-3 gap-2">
        {ESCALAS.map((escala, i) => {
          const marcado = nivel === i
          return (
            <button
              key={escala}
              type="button"
              role="radio"
              aria-checked={marcado}
              tabIndex={marcado ? 0 : -1}
              onClick={() => setNivel(i)}
              onKeyDown={(e) => {
                const passo = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
                if (!passo) return
                e.preventDefault()
                const j = (i + passo + ESCALAS.length) % ESCALAS.length
                setNivel(j)
                const irmaos = e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="radio"]')
                irmaos?.[j]?.focus()
              }}
              className={`flex min-h-24 flex-col items-center justify-center gap-1 rounded-[1.1rem] transition-[background-color,box-shadow] duration-200 ${
                marcado ? 'bg-marca-suave text-marca-escuro shadow-[inset_0_0_0_2px_var(--color-marca)]' : 'bg-papel text-tinta shadow-[inset_0_0_0_1.5px_var(--color-linha)]'
              }`}
            >
              <span aria-hidden="true" className="leading-none font-black tracking-[-.04em]" style={{ fontSize: `${1.35 * escala}rem` }}>Aa</span>
              <span className="text-sm font-bold">{NIVEIS[i]}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

/** Números pequenos dos atalhos, sempre atualizados (pedido novo em outro celular aparece aqui). */
function useResumo(perfil: Perfil) {
  return useAoVivo(() => {
    const e = ler()
    if (perfil.papel === 'vendedor') {
      const produtos = e.produtos.filter((p) => p.vendedor_id === perfil.id)
      return {
        ativos: e.pedidos.filter((p) => p.vendedor_id === perfil.id && p.status === 'recebido').length,
        produtos: produtos.length,
        esgotados: produtos.filter((p) => p.quantidade === 0).length,
        favoritos: 0,
      }
    }
    return {
      ativos: e.pedidos.filter((p) => p.cliente_id === perfil.id && ['recebido', 'aceito', 'pronto'].includes(p.status)).length,
      produtos: 0,
      esgotados: 0,
      favoritos: e.favoritos.filter((f) => f.usuario_id === perfil.id).length,
    }
  })
}

function desde(iso: string) {
  return new Date(iso).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
}

// ---------- tela ----------

export default function Conta() {
  const { perfil, temLoja } = useSessao()
  if (!perfil) return null // a rota já exige login
  return <ContaDe perfil={perfil} temLoja={temLoja} />
}

function ContaDe({ perfil, temLoja }: { perfil: Perfil; temLoja: boolean }) {
  const navigate = useNavigate()
  const toast = useToast()
  const [prefs, setPrefs] = useState<Record<ChavePref, boolean>>(() => ({ pedidos: lerPref('pedidos'), novidades: lerPref('novidades') }))
  const vendedor = perfil.papel === 'vendedor'
  const r = useResumo(perfil)

  function mudarPref(chave: ChavePref, valor: boolean) {
    gravarPref(chave, valor)
    setPrefs((p) => ({ ...p, [chave]: valor }))
  }

  function sairDaConta() {
    sair()
    navigate('/entrar', { replace: true })
    toast({ tipo: 'info', texto: 'Você saiu da conta. Até a próxima feira!' })
  }

  return (
    <section className="entra flex flex-col gap-7">
      <header className="cartao flex flex-col gap-4 p-5">
        <div className="flex items-center gap-4">
          <span aria-hidden="true" className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-tinta text-[1.4rem] font-black tracking-[-.04em] text-papel">
            {iniciais(perfil.nome)}
          </span>
          <div className="flex min-w-0 flex-col gap-0.5">
            <h1 className="titulo-tela truncate text-[1.625rem]">{perfil.nome}</h1>
            <p className="truncate text-[.9375rem] text-suave">{perfil.email}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="selo selo-marca">{vendedor ? 'Vende no bairro' : 'Compra no bairro'}</span>
          {perfil.bairro && (
            <span className="selo gap-1"><IconePino tamanho={13} /> {perfil.bairro}</span>
          )}
          <span className="text-sm text-fraco">No app desde {desde(perfil.criado_em)}</span>
        </div>
      </header>

      <Bloco titulo={vendedor ? 'Sua loja' : 'Suas compras'}>
        <nav aria-label={vendedor ? 'Atalhos da loja' : 'Atalhos das compras'} className="cartao flex flex-col divide-y divide-linha overflow-hidden">
          {vendedor ? (
            <>
              <Atalho para="/loja" icone={<IconeLoja tamanho={22} />} titulo="Minha loja"
                texto={temLoja ? 'Foto, história, horário e WhatsApp' : 'Falta montar: leva 2 minutos'} />
              <Atalho para="/painel/estoque" icone={<IconeCaixa tamanho={22} />} titulo="Estoque"
                texto={r.produtos === 0 ? 'Cadastre seu primeiro produto' : `${plural(r.produtos, 'produto', 'produtos')}${r.esgotados ? `, ${r.esgotados} ${r.esgotados === 1 ? 'esgotado' : 'esgotados'}` : ', nada esgotado'}`} />
              <Atalho para="/painel" icone={<IconeGrafico tamanho={22} />} titulo="Resumo da semana"
                texto={r.ativos ? `${plural(r.ativos, 'pedido esperando', 'pedidos esperando')} você` : 'Quanto você vendeu e o que mais saiu'} />
            </>
          ) : (
            <>
              <Atalho para="/pedidos" icone={<IconeRecibo tamanho={22} />} titulo="Pedidos"
                texto={r.ativos ? `${plural(r.ativos, 'pedido em andamento', 'pedidos em andamento')}` : 'Acompanhe e peça de novo'} />
              <Atalho para="/favoritos" icone={<IconeCoracao tamanho={22} />} titulo="Favoritos"
                texto={r.favoritos ? `${plural(r.favoritos, 'loja salva', 'lojas salvas')}` : 'Toque no coração de uma loja para salvar'} />
            </>
          )}
        </nav>
      </Bloco>

      <Bloco titulo="Preferências">
        <div className="cartao flex flex-col divide-y divide-linha">
          <TamanhoLetra />
          <Interruptor id="pref-pedidos" titulo="Pedidos e status" ligado={prefs.pedidos} aoMudar={(v) => mudarPref('pedidos', v)}
            texto={vendedor ? 'Avisa na hora quando chega pedido novo.' : 'Avisa quando a vendedora aceitar ou deixar pronto.'} />
          <Interruptor id="pref-novidades" titulo="Novidades do bairro" ligado={prefs.novidades} aoMudar={(v) => mudarPref('novidades', v)}
            texto="Lojas novas perto de você. No máximo 1 aviso por semana." />
        </div>
      </Bloco>

      <Bloco titulo="Privacidade">
        <div className="cartao flex flex-col gap-4 p-5">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-bom-suave text-bom"><IconeEscudo tamanho={20} /></span>
            <p className="titulo-cartao">O que fica protegido</p>
          </div>
          <ul className="flex flex-col gap-3 text-[.9375rem] leading-relaxed text-suave">
            <li className="flex gap-3">
              <span aria-hidden="true" className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-tinta/40" />
              {vendedor
                ? 'Seu endereço fica só com você. Quem compra vê o bairro e a distância aproximada, como "~1,5 km".'
                : 'Seu endereço não fica guardado no app. Entrega e retirada são combinadas no WhatsApp.'}
            </li>
            <li className="flex gap-3">
              <span aria-hidden="true" className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-tinta/40" />
              Seguimos a LGPD: pedimos só o que o app usa, e você pode pedir para apagar sua conta.
            </li>
            <li className="flex gap-3">
              <span aria-hidden="true" className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-tinta/40" />
              No modo demonstração, pessoas e pedidos são fictícios e ficam só neste aparelho.
            </li>
          </ul>
        </div>
      </Bloco>

      <Bloco titulo="Sobre">
        <div className="cartao flex flex-col gap-4 p-5">
          <div className="flex items-center gap-3">
            <Logo tamanho={40} />
            <div className="flex flex-col">
              <p className="font-extrabold text-tinta">Feira Vizinha <span className="tabular font-semibold text-suave">· versão {VERSAO}</span></p>
              <p className="text-sm text-suave">Feira Vizinha · Projeto Integrador · Guilda Digital</p>
            </div>
          </div>
          <a href="/apresentacao" target="_top" className="btn btn-linha btn-sm self-start">
            <IconePlay tamanho={16} /> Abrir modo apresentação
          </a>
        </div>
      </Bloco>

      <button type="button" className="btn btn-perigo w-full" onClick={sairDaConta}>
        <IconeSair tamanho={20} /> Sair da conta
      </button>
    </section>
  )
}
