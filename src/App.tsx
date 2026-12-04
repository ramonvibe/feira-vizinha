import { lazy, Suspense, type ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { ProvedorSessao, rotaInicial, useSessao } from './lib/sessao'
import type { Papel } from './lib/tipos'
// telas do vendedor em pedaços separados: o cliente só baixa o que usa (RNF03)
const Painel = lazy(() => import('./paginas/Painel'))
const Loja = lazy(() => import('./paginas/Loja'))
const ProdutoForm = lazy(() => import('./paginas/ProdutoForm'))
import Topo from './componentes/Topo'
import { Carregando } from './componentes/Estados'
import Entrar from './paginas/Entrar'
import Inicio from './paginas/Inicio'
import VendedorPagina from './paginas/VendedorPagina'
import PedidoOk from './paginas/PedidoOk'
import MeusPedidos from './paginas/MeusPedidos'

// Barra a rota se não houver login ou se o papel for outro.
function Exigir({ papel, children }: { papel: Papel; children: ReactNode }) {
  const { carregando, user, perfil, temLoja } = useSessao()
  const local = useLocation()
  if (carregando) return <Carregando />
  if (!user || !perfil) return <Navigate to="/entrar" state={{ from: local.pathname }} replace />
  if (perfil.papel !== papel) return <Navigate to={rotaInicial(perfil, temLoja)} replace />
  return children
}

export default function App() {
  return (
    <BrowserRouter>
      <ProvedorSessao>
        <Topo />
        <main className="mx-auto max-w-xl px-4 pt-4 pb-32">
          <Suspense fallback={<Carregando />}>
          <Routes>
            <Route path="/entrar" element={<Entrar />} />
            <Route path="/" element={<Inicio />} />
            <Route path="/vendedor/:id" element={<VendedorPagina />} />
            <Route path="/pedido/:id/ok" element={<Exigir papel="cliente"><PedidoOk /></Exigir>} />
            <Route path="/meus-pedidos" element={<Exigir papel="cliente"><MeusPedidos /></Exigir>} />
            <Route path="/painel" element={<Exigir papel="vendedor"><Painel /></Exigir>} />
            <Route path="/loja" element={<Exigir papel="vendedor"><Loja /></Exigir>} />
            <Route path="/produto/novo" element={<Exigir papel="vendedor"><ProdutoForm /></Exigir>} />
            <Route path="/produto/:id" element={<Exigir papel="vendedor"><ProdutoForm /></Exigir>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          </Suspense>
        </main>
      </ProvedorSessao>
    </BrowserRouter>
  )
}
