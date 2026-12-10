import { lazy, Suspense, useEffect, type ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom'
import { ProvedorSessao, rotaInicial, useSessao } from './lib/sessao'
import type { Papel } from './lib/tipos'
import { BarraAbas, Topo } from './componentes/Topo'
import { Esqueleto, ProvedorToast } from './componentes/ui'
import Inicio from './paginas/Inicio'
import VendedorPagina from './paginas/VendedorPagina'

// Telas carregadas sob demanda: o cliente só baixa o que usa (RNF03).
const Entrar = lazy(() => import('./paginas/Entrar'))
const Sacola = lazy(() => import('./paginas/Sacola'))
const Pedido = lazy(() => import('./paginas/Pedido'))
const MeusPedidos = lazy(() => import('./paginas/MeusPedidos'))
const Favoritos = lazy(() => import('./paginas/Favoritos'))
const Conta = lazy(() => import('./paginas/Conta'))
const Notificacoes = lazy(() => import('./paginas/Notificacoes'))
const Painel = lazy(() => import('./paginas/Painel'))
const PainelPedidos = lazy(() => import('./paginas/PainelPedidos'))
const Estoque = lazy(() => import('./paginas/Estoque'))
const ProdutoForm = lazy(() => import('./paginas/ProdutoForm'))
const Loja = lazy(() => import('./paginas/Loja'))
const Apresentacao = lazy(() => import('./paginas/Apresentacao'))

// Barra a rota se não houver login ou se o papel for outro.
function Exigir({ papel, children }: { papel?: Papel; children: ReactNode }) {
  const { carregando, perfil, temLoja } = useSessao()
  const local = useLocation()
  if (carregando) return <Esqueleto />
  if (!perfil) return <Navigate to="/entrar" state={{ de: local.pathname }} replace />
  if (papel && perfil.papel !== papel) return <Navigate to={rotaInicial(perfil, temLoja)} replace />
  return children
}

// Uma tela nova por produto: trocar de produto não reaproveita o formulário anterior.
function ProdutoPorId() {
  const { id } = useParams()
  return <ProdutoForm key={id} />
}

function RolarParaTopo() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

function Aplicativo() {
  return (
    <div className="relative mx-auto min-h-dvh max-w-[30rem] bg-papel lg:shadow-[0_0_0_1px_var(--color-linha),0_40px_120px_-40px_rgb(23_32_51/35%)]">
      <Topo />
      <main className="px-4 pt-4 pb-32">
        <Suspense fallback={<Esqueleto />}>
          <Routes>
            <Route path="/entrar" element={<Entrar />} />
            <Route path="/" element={<Inicio />} />
            <Route path="/vendedor/:id" element={<VendedorPagina />} />
            <Route path="/sacola" element={<Sacola />} />
            <Route path="/favoritos" element={<Exigir papel="cliente"><Favoritos /></Exigir>} />
            <Route path="/pedidos" element={<Exigir papel="cliente"><MeusPedidos /></Exigir>} />
            <Route path="/pedido/:id" element={<Exigir><Pedido /></Exigir>} />
            <Route path="/conta" element={<Exigir><Conta /></Exigir>} />
            <Route path="/notificacoes" element={<Exigir><Notificacoes /></Exigir>} />
            <Route path="/painel" element={<Exigir papel="vendedor"><Painel /></Exigir>} />
            <Route path="/painel/pedidos" element={<Exigir papel="vendedor"><PainelPedidos /></Exigir>} />
            <Route path="/painel/estoque" element={<Exigir papel="vendedor"><Estoque /></Exigir>} />
            <Route path="/produto/novo" element={<Exigir papel="vendedor"><ProdutoForm key="novo" /></Exigir>} />
            <Route path="/produto/:id" element={<Exigir papel="vendedor"><ProdutoPorId /></Exigir>} />
            <Route path="/loja" element={<Exigir papel="vendedor"><Loja /></Exigir>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </main>
      <BarraAbas />
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <ProvedorSessao>
        <ProvedorToast>
          <RolarParaTopo />
          <Routes>
            <Route path="/apresentacao" element={<Suspense fallback={null}><Apresentacao /></Suspense>} />
            <Route path="*" element={<Aplicativo />} />
          </Routes>
        </ProvedorToast>
      </ProvedorSessao>
    </BrowserRouter>
  )
}
