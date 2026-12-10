import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { meusProdutos, pedidosRecebidos, resumoVendas } from '../dados/api'
import { useDados } from '../lib/dados'
import { plural, reais, saudacao } from '../lib/formato'
import { useSessao } from '../lib/sessao'
import type { Pedido, Produto, ResumoVendas } from '../lib/tipos'
import { IconeAlerta, IconeAvancar, IconeMais, IconeSeta } from '../componentes/icones'
import { ErroCarga, Esqueleto, Foto, TituloSecao } from '../componentes/ui'
import CartaoPedido from '../componentes/vendedor/CartaoPedido'
import GraficoSemana from '../componentes/vendedor/GraficoSemana'
import { useAvisoPedidoNovo } from '../componentes/vendedor/avisos'
import { dataDeHoje, ehHoje, reaisInteiro, VENDIDO } from '../componentes/vendedor/util'

interface Dados {
  pedidos: Pedido[]
  resumo: ResumoVendas
  produtos: Produto[]
}

// Aba "Hoje" da vendedora: o que precisa de resposta, como está o dia e como foi a semana.
export default function Painel() {
  const { perfil, temLoja } = useSessao()
  const carga = useDados<Dados>(async () => {
    const [pedidos, resumo, produtos] = await Promise.all([pedidosRecebidos(), resumoVendas(), meusProdutos()])
    return { pedidos, resumo, produtos }
  }, [])
  useAvisoPedidoNovo(carga.dados?.pedidos ?? null)
  // Cartões em que a vendedora mexeu ficam à vista, com o status novo (feedback no lugar do toque).
  const [mexidos, setMexidos] = useState<Set<string>>(() => new Set())

  if (!temLoja) return <Navigate to="/loja" replace />

  const nome = perfil?.nome ?? ''
  const cabecalho = (
    <header className="flex flex-col gap-3">
      <p className="text-sm font-semibold text-suave">{dataDeHoje()}</p>
      <h1 className="titulo-tela">{saudacao()}, {nome}</h1>
      <p className="inline-flex items-center gap-2.5 self-start rounded-full bg-superficie py-1.5 pr-3.5 pl-3 text-sm font-bold text-tinta shadow-[inset_0_0_0_1px_var(--color-linha)]">
        <span className="pulso" aria-hidden="true" /> Loja aberta · recebendo pedidos
      </p>
    </header>
  )

  if (carga.carregando) {
    return (
      <section className="flex flex-col gap-6 entra">
        {cabecalho}
        <Esqueleto linhas={1} altura="h-40" />
        <Esqueleto linhas={2} altura="h-28" />
      </section>
    )
  }
  if (carga.erro || !carga.dados) {
    return (
      <section className="flex flex-col gap-6">
        {cabecalho}
        <ErroCarga texto={carga.erro ?? 'Não deu para carregar o painel.'} aoTentar={carga.recarregar} />
      </section>
    )
  }

  const { pedidos, resumo, produtos } = carga.dados
  const esperando = pedidos
    .filter((p) => p.status === 'recebido' || (mexidos.has(p.id) && p.status !== 'entregue'))
    .sort((a, b) => a.criado_em.localeCompare(b.criado_em))
  const novos = pedidos.filter((p) => p.status === 'recebido').length
  const deHoje = pedidos.filter((p) => ehHoje(p.criado_em) && p.status !== 'recusado')
  const vendidoHoje = deHoje.filter((p) => VENDIDO.has(p.status)).reduce((s, p) => s + Math.round(p.total * 100), 0) / 100
  const aPreparar = pedidos.filter((p) => p.status === 'aceito').length
  const prontos = pedidos.filter((p) => p.status === 'pronto').length
  const acabando = produtos.filter((p) => p.quantidade <= 2).sort((a, b) => a.quantidade - b.quantidade)
  const marcar = (id: string) => setMexidos((s) => new Set(s).add(id))

  return (
    <section className="flex flex-col gap-8 entra">
      {cabecalho}

      {esperando.length > 0 && (
        <section aria-labelledby="titulo-esperando" className="flex flex-col gap-3">
          <h2 id="titulo-esperando" className="titulo-secao" aria-live="polite">
            {novos > 0 ? `${plural(novos, 'pedido esperando', 'pedidos esperando')} resposta` : 'Tudo respondido por agora'}
          </h2>
          <div className="flex flex-col gap-3 entra-lista">
            {esperando.map((p) => <CartaoPedido key={p.id} pedido={p} aoMexer={marcar} compacto />)}
          </div>
          <Link to="/painel/pedidos" className="flex min-h-11 items-center justify-center gap-1.5 text-[.9375rem] font-bold text-marca underline-offset-4 hover:underline">
            Ver todos os pedidos <IconeAvancar tamanho={16} />
          </Link>
        </section>
      )}

      <section aria-labelledby="titulo-hoje" className="flex flex-col gap-3">
        <h2 id="titulo-hoje" className="titulo-secao">Hoje</h2>
        <div className="cartao grid grid-cols-2 overflow-hidden">
          <Numero rotulo="Vendido hoje" valor={reais(vendidoHoje)} nota="já aceitos" />
          <Numero rotulo="Pedidos hoje" valor={String(deHoje.length)} nota={novos ? `${novos} sem resposta` : 'todos respondidos'} borda="esquerda" />
          <Numero rotulo="A preparar" valor={String(aPreparar)} nota={aPreparar ? 'na fila' : 'nada na fila'} link="/painel/pedidos?filtro=preparando" borda="cima" />
          <Numero rotulo="Prontos para retirar" valor={String(prontos)} nota={prontos ? 'esperando o cliente' : 'nenhum parado'} link="/painel/pedidos?filtro=prontos" borda="ambas" />
        </div>
      </section>

      {acabando.length > 0 && (
        <section aria-label="Acabando no estoque" className="flex flex-col gap-3">
          <TituloSecao titulo="Acabando no estoque" link="/painel/estoque" rotuloLink="Abrir estoque" />
          <ul className="cartao flex flex-col divide-y divide-linha">
            {acabando.map((p) => (
              <li key={p.id} className="flex items-center gap-3 p-3 pr-3.5">
                <Foto url={p.foto_url} nome={p.nome} className="h-12 w-12 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold text-tinta">{p.nome}</p>
                  <p className={`flex items-center gap-1.5 text-sm font-semibold ${p.quantidade === 0 ? 'text-ruim' : 'text-aviso'}`}>
                    <IconeAlerta tamanho={14} />
                    {p.quantidade === 0 ? 'Esgotado: não aparece para pedir' : p.quantidade === 1 ? 'Só resta 1' : `Restam ${p.quantidade}`}
                  </p>
                </div>
                <Link to={`/painel/estoque?repor=${p.id}`} className="btn btn-linha btn-sm min-h-11 shrink-0" aria-label={`Repor ${p.nome}`}>
                  <IconeMais tamanho={18} /> Repor
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Semana resumo={resumo} />

      <div className="flex flex-col gap-2">
        <Link to="/produto/novo" className={`btn ${novos > 0 ? 'btn-escuro' : 'btn-marca'} min-h-14 w-full text-lg`}>
          <IconeMais tamanho={22} /> Cadastrar produto
        </Link>
        <p className="text-center text-sm text-suave">Foto, nome, preço e quantidade. Leva menos de 2 minutos.</p>
      </div>

      <Link to={`/vendedor/${perfil?.id}`} className="flex items-center justify-between gap-3 rounded-2xl px-1 py-2 text-[.9375rem] font-bold text-tinta">
        Ver minha loja como o cliente vê
        <IconeSeta tamanho={18} />
      </Link>
    </section>
  )
}

function Numero({ rotulo, valor, nota, link, borda }: { rotulo: string; valor: string; nota: string; link?: string; borda?: 'esquerda' | 'cima' | 'ambas' }) {
  const linhas = borda === 'esquerda' ? 'border-l' : borda === 'cima' ? 'border-t' : borda === 'ambas' ? 'border-t border-l' : ''
  const corpo = (
    <>
      <span className="text-[.8125rem] font-semibold text-suave">{rotulo}</span>
      <span className="tabular mt-1 text-[1.625rem] leading-none font-black tracking-[-.045em] text-tinta">{valor}</span>
      <span className="mt-1.5 flex items-center gap-1 text-xs font-medium text-fraco">
        {nota}
        {link && <IconeAvancar tamanho={12} />}
      </span>
    </>
  )
  const classe = `flex min-h-[6.5rem] flex-col justify-start border-linha px-4 py-3.5 ${linhas}`
  return link ? (
    <Link to={link} className={`${classe} transition-colors hover:bg-papel focus-visible:-outline-offset-4`}>{corpo}</Link>
  ) : (
    <div className={classe}>{corpo}</div>
  )
}

/** Resumo da semana: feedback de competência em frase, gráfico, ticket médio, clientes novos e mais vendidos. */
function Semana({ resumo }: { resumo: ResumoVendas }) {
  const { totalSemana: total, totalSemanaAnterior: antes } = resumo
  const pct = antes > 0 ? Math.round(((total - antes) / antes) * 100) : null
  const comparacao =
    total === 0
      ? 'Quando os pedidos forem aceitos, as vendas aparecem aqui.'
      : pct === null
        ? 'Sua primeira semana com vendas pelo app.'
        : pct > 0
          ? `${pct}% a mais que a semana anterior.`
          : pct === 0
            ? 'O mesmo que a semana anterior.'
            : `Na semana anterior foram ${reaisInteiro(antes)}.`
  const maxVendido = Math.max(...resumo.maisVendidos.map((m) => m.quantidade), 1)

  return (
    <section aria-labelledby="titulo-semana" className="flex flex-col gap-3">
      <h2 id="titulo-semana" className="titulo-secao">Sua semana</h2>
      <div className="cartao flex flex-col gap-5 p-5">
        <div>
          <p className="text-[1.5rem] leading-tight font-black tracking-[-.04em] text-tinta">
            <span className="tabular">{reaisInteiro(total)}</span> esta semana
          </p>
          <p className={`mt-1 font-semibold ${pct !== null && pct > 0 ? 'text-bom' : 'text-suave'}`}>{comparacao}</p>
        </div>

        <GraficoSemana dias={resumo.dias} />

        <dl className="grid grid-cols-3 gap-2 border-t border-linha pt-4 text-center">
          <Mini rotulo="Pedidos" valor={String(resumo.pedidosSemana)} />
          <Mini rotulo="Ticket médio" valor={reais(resumo.ticketMedio)} />
          <Mini rotulo="Clientes novos" valor={String(resumo.clientesNovos)} />
        </dl>

        {resumo.maisVendidos.length > 0 && (
          <div className="flex flex-col gap-3 border-t border-linha pt-4">
            <h3 className="text-[.8125rem] font-black tracking-[.14em] text-suave uppercase">Mais vendidos</h3>
            <ol className="flex flex-col gap-3">
              {resumo.maisVendidos.map((m, i) => (
                <li key={m.nome} className="flex flex-col gap-1.5">
                  <div className="flex items-baseline gap-2 text-[.9375rem]">
                    <span className="tabular w-4 font-black text-fraco">{i + 1}</span>
                    <span className="min-w-0 flex-1 truncate font-semibold text-tinta">{m.nome}</span>
                    <span className="tabular font-black text-tinta">{m.quantidade}</span>
                    <span className="tabular w-[4.5rem] text-right text-sm text-suave">{reaisInteiro(m.total)}</span>
                  </div>
                  <div className="ml-6 h-1.5 rounded-full bg-papel-2" aria-hidden="true">
                    <div className={`h-full rounded-full ${i === 0 ? 'bg-suave' : 'bg-papel-3'}`} style={{ width: `${(m.quantidade / maxVendido) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </section>
  )
}

function Mini({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-xs font-semibold text-suave">{rotulo}</dt>
      <dd className="tabular text-lg leading-none font-black tracking-[-.035em] text-tinta">{valor}</dd>
    </div>
  )
}
