import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { aplicarNivel, lerNivel } from './lib/escala'

// Aplica o tamanho de letra salvo antes de desenhar a tela (evita "pulo").
aplicarNivel(lerNivel())

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
