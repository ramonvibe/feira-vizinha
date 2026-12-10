import type { ReactNode } from 'react'

// Ícones próprios, estilo Lucide: grade 24, traço 2, pontas redondas. Decorativos (aria-hidden):
// quem diz o que o botão faz é o texto ou o aria-label dele. Nunca emoji.
function Svg({ children, tamanho = 24, cheio = false }: { children: ReactNode; tamanho?: number; cheio?: boolean }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill={cheio ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" className="shrink-0">
      {children}
    </svg>
  )
}
type P = { tamanho?: number }
type PC = P & { cheio?: boolean }

export const IconeMais = (p: P) => <Svg {...p}><path d="M12 5v14M5 12h14" /></Svg>
export const IconeMenos = (p: P) => <Svg {...p}><path d="M5 12h14" /></Svg>
export const IconeLupa = (p: P) => <Svg {...p}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></Svg>
export const IconePino = (p: P) => <Svg {...p}><path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z" /><circle cx="12" cy="10" r="2.5" /></Svg>
export const IconeAlvo = (p: P) => <Svg {...p}><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="3" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2" /></Svg>
export const IconeConversa = (p: P) => <Svg {...p}><path d="M21 12a8 8 0 0 1-11.8 7L4 20l1.2-4.8A8 8 0 1 1 21 12z" /></Svg>
export const IconeCamera = (p: P) => <Svg {...p}><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></Svg>
export const IconeCheck = (p: P) => <Svg {...p}><path d="m5 12.5 4.5 4.5L19 7.5" /></Svg>
export const IconeSacola = (p: P) => <Svg {...p}><path d="M5 8h14l-1 12H6z" /><path d="M9 8a3 3 0 0 1 6 0" /></Svg>
export const IconeCasa = (p: P) => <Svg {...p}><path d="M4 11 12 4l8 7" /><path d="M6 10v10h12V10" /><path d="M10 20v-5h4v5" /></Svg>
export const IconeRecibo = (p: P) => <Svg {...p}><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z" /><path d="M9 8h6M9 12h6M9 16h3" /></Svg>
export const IconeCoracao = (p: PC) => <Svg {...p}><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" /></Svg>
export const IconeUsuario = (p: P) => <Svg {...p}><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></Svg>
export const IconeSino = (p: P) => <Svg {...p}><path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z" /><path d="M10 21h4" /></Svg>
export const IconeVoltar = (p: P) => <Svg {...p}><path d="m15 5-7 7 7 7" /></Svg>
export const IconeAvancar = (p: P) => <Svg {...p}><path d="m9 5 7 7-7 7" /></Svg>
export const IconeSeta = (p: P) => <Svg {...p}><path d="M7 17 17 7" /><path d="M7 7h10v10" /></Svg>
export const IconeEstrela = (p: PC) => <Svg {...p}><path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" /></Svg>
export const IconeCaixa = (p: P) => <Svg {...p}><path d="M3 8 12 3l9 5v8l-9 5-9-5z" /><path d="m3 8 9 5 9-5M12 13v8" /></Svg>
export const IconeLoja = (p: P) => <Svg {...p}><path d="M4 9 5.5 4h13L20 9" /><path d="M4 9h16v2a3 3 0 0 1-5.3 2A3 3 0 0 1 12 14a3 3 0 0 1-2.7-1A3 3 0 0 1 4 11z" /><path d="M5 13.5V20h14v-6.5" /></Svg>
export const IconeGrafico = (p: P) => <Svg {...p}><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></Svg>
export const IconeRelogio = (p: P) => <Svg {...p}><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></Svg>
export const IconeLixeira = (p: P) => <Svg {...p}><path d="M4 7h16M10 11v6M14 11v6" /><path d="M6 7l1 13h10l1-13M9 7V4h6v3" /></Svg>
export const IconeLapis = (p: P) => <Svg {...p}><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z" /><path d="m13.5 6.5 4 4" /></Svg>
export const IconeX = (p: P) => <Svg {...p}><path d="M6 6l12 12M18 6 6 18" /></Svg>
export const IconeEscudo = (p: P) => <Svg {...p}><path d="M12 3 5 6v5c0 4.5 3 8.5 7 10 4-1.5 7-5.5 7-10V6z" /><path d="m9 12 2 2 4-4" /></Svg>
export const IconeMoto = (p: P) => <Svg {...p}><circle cx="6" cy="17" r="3" /><circle cx="18" cy="17" r="3" /><path d="M9 17h6l-3-7h-3M15 6h3l2 6" /></Svg>
export const IconeSair = (p: P) => <Svg {...p}><path d="M10 17l5-5-5-5M15 12H3" /><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" /></Svg>
export const IconeLetra = (p: P) => <Svg {...p}><path d="M3 19 8.5 5h1L15 19M5 14h8M18 8v6M15 11h6" /></Svg>
export const IconeInfo = (p: P) => <Svg {...p}><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7.5v.5" /></Svg>
export const IconeAlerta = (p: P) => <Svg {...p}><path d="M12 4 2.5 20h19z" /><path d="M12 10v4M12 17v.5" /></Svg>
export const IconeFoto = (p: P) => <Svg {...p}><rect x="3" y="5" width="18" height="14" rx="3" /><circle cx="9" cy="10" r="1.8" /><path d="m21 16-5-5-8 8" /></Svg>
export const IconeCalendario = (p: P) => <Svg {...p}><rect x="4" y="5" width="16" height="15" rx="2.5" /><path d="M4 10h16M9 3v4M15 3v4" /></Svg>
export const IconeCompartilhar = (p: P) => <Svg {...p}><circle cx="18" cy="5" r="2.5" /><circle cx="6" cy="12" r="2.5" /><circle cx="18" cy="19" r="2.5" /><path d="m8.2 10.8 7.6-4.6M8.2 13.2l7.6 4.6" /></Svg>
export const IconeAtualizar = (p: P) => <Svg {...p}><path d="M20 11a8 8 0 0 0-14.3-4.9L4 8M4 4v4h4M4 13a8 8 0 0 0 14.3 4.9L20 16M20 20v-4h-4" /></Svg>
export const IconePlay = (p: P) => <Svg {...p}><path d="M7 4.5v15l12-7.5z" /></Svg>
export const IconeCelular = (p: P) => <Svg {...p}><rect x="6" y="2.5" width="12" height="19" rx="2.5" /><path d="M10.5 18.5h3" /></Svg>
export const IconeRaio = (p: P) => <Svg {...p}><path d="M13 2.5 4.5 13.5H12l-1 8 8.5-11H12z" /></Svg>
export const IconeDinheiro = (p: P) => <Svg {...p}><rect x="2.5" y="6" width="19" height="12" rx="2.5" /><circle cx="12" cy="12" r="2.5" /><path d="M6 9.5v.01M18 14.5v.01" /></Svg>
export const IconeTelaCheia = (p: P) => <Svg {...p}><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></Svg>
