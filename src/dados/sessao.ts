// Sessão do modo demonstração, separada por "janela".
// Na página /apresentacao há dois celulares (iframes) na mesma origem: um logado como cliente e outro
// como vendedora. Cada iframe guarda o nome da sua janela em window.name, que sobrevive à navegação.
// URL: /?janela=cliente&como=ana  →  entra automaticamente como ana@feira.test nessa janela.

const PREFIXO_NOME = 'fv-janela:'

function lerJanela(): string {
  if (typeof window === 'undefined') return 'principal'
  const params = new URLSearchParams(window.location.search)
  const daUrl = params.get('janela')
  if (daUrl && /^[a-z0-9-]{1,20}$/.test(daUrl)) {
    window.name = PREFIXO_NOME + daUrl
    return daUrl
  }
  if (window.name.startsWith(PREFIXO_NOME)) return window.name.slice(PREFIXO_NOME.length)
  return 'principal'
}

export const JANELA = lerJanela()
const CHAVE = `fv:sessao:${JANELA}`

/** `?como=ana` pedido na URL (login automático da apresentação), lido uma vez. */
export const COMO_NA_URL: string | null =
  typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get('como')

/** True quando o app está dentro de um celular da página /apresentacao. */
export const EM_APRESENTACAO = typeof window !== 'undefined' && window.self !== window.top

type Ouvinte = () => void
const ouvintes = new Set<Ouvinte>()

export function usuarioId(): string | null {
  try {
    return localStorage.getItem(CHAVE)
  } catch {
    return memoria
  }
}
let memoria: string | null = null

export function definirUsuario(id: string | null): void {
  memoria = id
  try {
    if (id) localStorage.setItem(CHAVE, id)
    else localStorage.removeItem(CHAVE)
  } catch {
    /* sem armazenamento: fica só em memória */
  }
  for (const o of [...ouvintes]) o()
}

export function assinarSessao(fn: Ouvinte): () => void {
  ouvintes.add(fn)
  return () => ouvintes.delete(fn)
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (ev) => {
    if (ev.key === CHAVE) for (const o of [...ouvintes]) o()
  })
}
