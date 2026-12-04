import type { ReactNode } from 'react'

// Ícones próprios: traço de 2 px, decorativos (o texto ou aria-label do botão diz o que fazer).
function Svg({ children }: { children: ReactNode }) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  )
}

export const IconeMais = () => (
  <Svg>
    <path d="M12 5v14M5 12h14" />
  </Svg>
)
export const IconeMenos = () => (
  <Svg>
    <path d="M5 12h14" />
  </Svg>
)
export const IconeLupa = () => (
  <Svg>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </Svg>
)
export const IconePino = () => (
  <Svg>
    <path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z" />
    <circle cx="12" cy="10" r="2.5" />
  </Svg>
)
export const IconeConversa = () => (
  <Svg>
    <path d="M21 12a8 8 0 0 1-11.8 7L4 20l1.2-4.8A8 8 0 1 1 21 12z" />
  </Svg>
)
export const IconeCamera = () => (
  <Svg>
    <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
    <circle cx="12" cy="13" r="3.5" />
  </Svg>
)
export const IconeCheck = () => (
  <Svg>
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </Svg>
)
export const IconeSacola = () => (
  <Svg>
    <path d="M5 8h14l-1 12H6z" />
    <path d="M9 8a3 3 0 0 1 6 0" />
  </Svg>
)
