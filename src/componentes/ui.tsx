// Peças de interface compartilhadas por todas as telas. Use estas antes de criar outra parecida.
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { iniciais } from '../lib/formato'
import { ROTULO_STATUS, type StatusPedido } from '../lib/tipos'
import { IconeAlerta, IconeCheck, IconeEstrela, IconeInfo, IconeMais, IconeMenos, IconeVoltar, IconeX } from './icones'

/** Foto de produto ou loja. Sem foto (ou se o arquivo falhar), um ladrilho com as iniciais. */
export function Foto({ url, nome, className = '', redonda = false, alt }: { url: string | null; nome: string; className?: string; redonda?: boolean; alt?: string }) {
  const [falhou, setFalhou] = useState(false)
  useEffect(() => setFalhou(false), [url])
  const forma = redonda ? 'rounded-full' : 'rounded-[1.1rem]'
  if (url && !falhou) {
    return <img src={url} alt={alt ?? ''} loading="lazy" decoding="async" onError={() => setFalhou(true)} className={`${forma} bg-papel-2 object-cover ${className}`} />
  }
  return (
    <div aria-hidden="true" className={`${forma} grid place-items-center bg-marca-suave font-black tracking-[-.04em] text-marca-escuro ${className}`}>
      <span className="text-[clamp(.9rem,40%,2rem)]">{iniciais(nome)}</span>
    </div>
  )
}

export function SeloStatus({ status }: { status: StatusPedido }) {
  return <span data-testid="status-pedido" className={`selo status-${status}`}>{ROTULO_STATUS[status]}</span>
}

/** Nota em estrelas + número. Sempre com texto ("4,8 · 32 avaliações"), nunca só o desenho. */
export function Nota({ nota, quantidade, compacta = false }: { nota: number | null; quantidade: number; compacta?: boolean }) {
  if (nota === null || quantidade === 0) return <span className="text-sm font-semibold text-suave">Novo no bairro</span>
  return (
    <span className="inline-flex items-center gap-1 text-sm font-bold text-tinta" aria-label={`Nota ${nota.toLocaleString('pt-BR')} de 5, ${quantidade} avaliações`}>
      <span className="text-marca"><IconeEstrela tamanho={16} cheio /></span>
      <span className="tabular">{nota.toLocaleString('pt-BR', { minimumFractionDigits: 1 })}</span>
      {!compacta && <span className="font-medium text-suave">· {quantidade} {quantidade === 1 ? 'avaliação' : 'avaliações'}</span>}
    </span>
  )
}

/** Cabeçalho de tela interna: voltar + título + ação opcional. */
export function CabecalhoTela({ titulo, sobretitulo, voltar, acao }: { titulo: string; sobretitulo?: string; voltar?: string | true; acao?: ReactNode }) {
  const navigate = useNavigate()
  return (
    <header className="flex items-end justify-between gap-3">
      <div className="flex min-w-0 flex-col gap-2">
        {voltar && (
          <button type="button" onClick={() => (voltar === true ? navigate(-1) : navigate(voltar))} className="btn btn-fantasma btn-sm -ml-3 self-start text-suave">
            <IconeVoltar tamanho={20} /> Voltar
          </button>
        )}
        {sobretitulo && <p className="sobretitulo">{sobretitulo}</p>}
        <h1 className="titulo-tela">{titulo}</h1>
      </div>
      {acao}
    </header>
  )
}

/** Estado vazio que ensina o próximo passo (não só "nada aqui"). */
export function Vazio({ titulo, texto, acao }: { titulo: string; texto: string; acao?: ReactNode }) {
  return (
    <div className="cartao flex flex-col items-start gap-3 p-6">
      <p className="titulo-cartao">{titulo}</p>
      <p className="apoio">{texto}</p>
      {acao}
    </div>
  )
}

export function Esqueleto({ linhas = 3, altura = 'h-24' }: { linhas?: number; altura?: string }) {
  return (
    <div role="status" aria-label="Carregando" className="flex flex-col gap-3">
      {Array.from({ length: linhas }, (_, i) => <div key={i} className={`esqueleto ${altura}`} />)}
    </div>
  )
}

export function Aviso({ tipo, children }: { tipo: 'erro' | 'ok' | 'info' | 'alerta'; children: ReactNode }) {
  const Icone = tipo === 'ok' ? IconeCheck : tipo === 'info' ? IconeInfo : IconeAlerta
  return (
    <div role={tipo === 'erro' ? 'alert' : 'status'} className={`aviso aviso-${tipo}`}>
      <span className="mt-0.5"><Icone tamanho={20} /></span>
      <div className="min-w-0">{children}</div>
    </div>
  )
}

export function ErroCarga({ texto, aoTentar }: { texto: string; aoTentar?: () => void }) {
  return (
    <Aviso tipo="erro">
      <p>{texto}</p>
      {aoTentar && <button type="button" className="btn btn-linha btn-sm mt-3" onClick={aoTentar}>Tentar de novo</button>}
    </Aviso>
  )
}

/** −  2  + com alvos de 44 px. */
export function Quantidade({ valor, min = 0, max, aoMudar, rotulo }: { valor: number; min?: number; max: number; aoMudar: (n: number) => void; rotulo: string }) {
  return (
    <div className="inline-flex items-center gap-1 rounded-full bg-papel-2 p-1" role="group" aria-label={rotulo}>
      <button type="button" className="btn btn-icone btn-sm bg-superficie shadow-sm" aria-label={`Tirar um de ${rotulo}`} disabled={valor <= min} onClick={() => aoMudar(valor - 1)}>
        <IconeMenos tamanho={18} />
      </button>
      <span className="tabular min-w-8 text-center text-lg font-black" aria-live="polite">{valor}</span>
      <button type="button" className="btn btn-icone btn-sm bg-superficie shadow-sm" aria-label={`Mais um de ${rotulo}`} disabled={valor >= max} onClick={() => aoMudar(valor + 1)}>
        <IconeMais tamanho={18} />
      </button>
    </div>
  )
}

/** Link "Ver tudo" de seção. */
export function TituloSecao({ titulo, link, rotuloLink = 'Ver tudo' }: { titulo: string; link?: string; rotuloLink?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <h2 className="titulo-secao">{titulo}</h2>
      {link && <Link to={link} className="text-sm font-bold text-marca underline-offset-4 hover:underline">{rotuloLink}</Link>}
    </div>
  )
}

// ---------- toasts ----------

interface Toast {
  id: number
  texto: string
  tipo: 'ok' | 'erro' | 'info'
  acao?: { rotulo: string; fazer: () => void }
}
const ContextoToast = createContext<(t: Omit<Toast, 'id'>) => void>(() => {})

/** Mensagem curta no pé da tela. Para desfazer, passe `acao` (melhor que "tem certeza?"). */
export function useToast() {
  return useContext(ContextoToast)
}

export function ProvedorToast({ children }: { children: ReactNode }) {
  const [lista, setLista] = useState<Toast[]>([])
  const seq = useRef(0)
  const fechar = useCallback((id: number) => setLista((l) => l.filter((t) => t.id !== id)), [])
  const mostrar = useCallback(
    (t: Omit<Toast, 'id'>) => {
      const id = ++seq.current
      setLista((l) => [...l.slice(-2), { ...t, id }])
      setTimeout(() => fechar(id), t.acao ? 6000 : 3800)
    },
    [fechar],
  )
  return (
    <ContextoToast.Provider value={mostrar}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex flex-col items-center gap-2 px-4">
        {lista.map((t) => (
          <div key={t.id} className="pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-2xl bg-tinta py-3 pr-2 pl-4 text-papel shadow-[0_18px_40px_-14px_rgb(23_32_51/70%)]" style={{ animation: 'sobe-toast 320ms var(--ease-saida) both' }}>
            <span className={t.tipo === 'erro' ? 'text-[#fca5a5]' : t.tipo === 'ok' ? 'text-[#86efac]' : 'text-marca-fg'}>
              {t.tipo === 'erro' ? <IconeAlerta tamanho={20} /> : t.tipo === 'ok' ? <IconeCheck tamanho={20} /> : <IconeInfo tamanho={20} />}
            </span>
            <p className="flex-1 text-[.9375rem] font-semibold leading-snug">{t.texto}</p>
            {t.acao && (
              <button type="button" className="btn btn-sm text-marca-fg" onClick={() => { t.acao!.fazer(); fechar(t.id) }}>
                {t.acao.rotulo}
              </button>
            )}
            <button type="button" aria-label="Fechar aviso" className="btn btn-icone btn-sm text-papel/70" onClick={() => fechar(t.id)}>
              <IconeX tamanho={18} />
            </button>
          </div>
        ))}
      </div>
    </ContextoToast.Provider>
  )
}
