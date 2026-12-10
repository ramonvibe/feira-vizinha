// API do app. No modo demonstração ela fala com o banco simulado (src/dados/banco.ts) e aplica as mesmas
// regras das funções do Supabase (supabase/migrations): busca sem coordenadas (RNF01), preço vindo do banco,
// estoque baixado de forma atômica no aceite (RF05 / BUG-001), cada um só mexe no que é seu.
// Todas as funções são assíncronas e têm uma pequena espera, como uma rede 4G de verdade.
import { alterar, ler, novoId, recomecar } from './banco'
import { definirUsuario, usuarioId } from './sessao'
import { gerarSemente, SENHA_DEMO, type Estado, type Usuario } from './semente'
import type {
  Avaliacao,
  Bairro,
  Categoria,
  Evento,
  Notificacao,
  Papel,
  Pedido,
  Perfil,
  Produto,
  ResumoVendas,
  Retirada,
  StatusPedido,
  TipoEvento,
  Vendedor,
  VendedorBusca,
  VendedorDetalhe,
} from '../lib/tipos'

/** Erro com frase pronta para mostrar ao usuário (o problema e o que fazer). */
export class ErroApp extends Error {
  readonly codigo: string
  constructor(mensagem: string, codigo = 'erro') {
    super(mensagem)
    this.codigo = codigo
  }
}

export function mensagemDe(erro: unknown): string {
  if (erro instanceof ErroApp) return erro.message
  return 'Algo deu errado. Tente de novo em instantes.'
}

const espera = (min = 160, max = 420) =>
  new Promise<void>((ok) => setTimeout(ok, import.meta.env?.MODE === 'test' ? 0 : min + Math.random() * (max - min)))

const agora = () => new Date().toISOString()
const centavos = (n: number) => Math.round(n * 100)
const somar = (itens: { preco: number; quantidade: number }[]) => itens.reduce((s, i) => s + centavos(i.preco) * i.quantidade, 0) / 100
export const numeroPedido = (n: number) => '#' + String(n).padStart(4, '0')

function semAcento(t: string) {
  return t.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
}

function perfilDe(u: Usuario): Perfil {
  return { id: u.id, papel: u.papel, nome: u.nome, email: u.email, bairro: u.bairro, criado_em: u.criado_em }
}

function eu(e: Estado, papel?: Papel): Usuario {
  const id = usuarioId()
  const u = id ? e.usuarios.find((x) => x.id === id) : undefined
  if (!u) throw new ErroApp('Sua sessão acabou. Entre de novo.', 'sessao')
  if (papel && u.papel !== papel) throw new ErroApp('Essa área é só para ' + (papel === 'vendedor' ? 'vendedores.' : 'clientes.'), 'papel')
  return u
}

function registrar(e: Estado, tipo: TipoEvento, texto: string) {
  e.eventos.unshift({ id: novoId('ev'), tipo, texto, em: agora() })
  e.eventos = e.eventos.slice(0, 60)
}

function notificar(e: Estado, n: Omit<Notificacao, 'id' | 'lida' | 'criado_em'>) {
  e.notificacoes.unshift({ ...n, id: novoId('n'), lida: false, criado_em: agora() })
}

// ---------- distância (RNF01) ----------

export interface Local {
  lat: number
  lng: number
  origem: 'gps' | 'bairro'
  bairro: string
}

function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const rad = (g: number) => (g * Math.PI) / 180
  const dLat = rad(b.lat - a.lat)
  const dLng = rad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 6371 * 2 * Math.asin(Math.sqrt(h))
}

/** Arredonda a 0,5 km (mínimo 0,5): a distância exata entregaria a casa de quem vende. */
export function arredondarKm(km: number): number {
  return Math.max(0.5, Math.round(km * 2) / 2)
}
export function textoDistancia(km: number): string {
  return '~' + arredondarKm(km).toLocaleString('pt-BR', { minimumFractionDigits: km >= 10 ? 0 : 1, maximumFractionDigits: 1 }).replace(',0', '') + ' km'
}

function notaDe(e: Estado, vendedorId: string) {
  const av = e.avaliacoes.filter((a) => a.vendedor_id === vendedorId)
  if (av.length === 0) return { nota: null, avaliacoes: 0 }
  return { nota: Math.round((av.reduce((s, a) => s + a.nota, 0) / av.length) * 10) / 10, avaliacoes: av.length }
}

function paraBusca(e: Estado, v: Vendedor, local: Local | null): VendedorBusca {
  const loc = e.locais.find((l) => l.vendedor_id === v.id)
  const km = local && loc ? arredondarKm(haversineKm(local, loc)) : 0
  const prods = e.produtos.filter((p) => p.vendedor_id === v.id)
  const disp = prods.filter((p) => p.quantidade > 0)
  return {
    id: v.id, nome_loja: v.nome_loja, dono: v.dono, bairro: v.bairro, categoria: v.categoria, foto_url: v.foto_url,
    distancia: local ? textoDistancia(km) : v.bairro, km, ...notaDe(e, v.id),
    destaques: disp.slice(0, 3).map((p) => p.nome), disponiveis: disp.length,
  }
}

// ---------- conta ----------

export async function entrar(email: string, senha: string): Promise<Perfil> {
  await espera(350, 700)
  const u = ler().usuarios.find((x) => x.email.toLowerCase() === email.trim().toLowerCase())
  if (!u || u.senha !== senha) throw new ErroApp('E-mail ou senha errados. Confira e tente de novo.', 'login')
  definirUsuario(u.id)
  return perfilDe(u)
}

/** Login direto pelo apelido (ana, marta…), usado pela apresentação e pelos atalhos da tela de entrar. */
export function entrarComo(apelido: string): Perfil | null {
  const u = ler().usuarios.find((x) => x.email.split('@')[0] === apelido)
  if (!u) return null
  definirUsuario(u.id)
  return perfilDe(u)
}

export async function cadastrar(d: { nome: string; email: string; senha: string; papel: Papel; bairro: string | null }): Promise<Perfil> {
  await espera(400, 800)
  const email = d.email.trim().toLowerCase()
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new ErroApp('O e-mail não parece certo. Confira e escreva de novo.', 'email')
  if (d.senha.length < 6) throw new ErroApp('A senha é curta. Use pelo menos 6 caracteres.', 'senha')
  if (d.nome.trim().length < 2) throw new ErroApp('Escreva seu nome.', 'nome')
  const u = alterar((e) => {
    if (e.usuarios.some((x) => x.email === email)) throw new ErroApp('Esse e-mail já tem conta. Use "Entrar".', 'existe')
    const novo: Usuario = { id: novoId(d.papel === 'vendedor' ? 'v' : 'c'), email, senha: d.senha, nome: d.nome.trim(), papel: d.papel, bairro: d.bairro, criado_em: agora() }
    e.usuarios.push(novo)
    return novo
  })
  definirUsuario(u.id)
  return perfilDe(u)
}

export function sair(): void {
  definirUsuario(null)
}

/** Síncrono: quem está logado nesta janela, e se já tem loja. */
export function perfilAtual(): { perfil: Perfil | null; temLoja: boolean } {
  const id = usuarioId()
  const e = ler()
  const u = id ? e.usuarios.find((x) => x.id === id) : undefined
  if (!u) return { perfil: null, temLoja: false }
  return { perfil: perfilDe(u), temLoja: e.vendedores.some((v) => v.id === u.id) }
}

export const contasDemo = {
  senha: SENHA_DEMO,
  clientes: ['ana@feira.test', 'bruno@feira.test', 'lucas@feira.test', 'rita@feira.test'],
  vendedores: ['marta@feira.test', 'julia@feira.test', 'antonio@feira.test'],
}

// ---------- localização ----------

export async function listarBairros(): Promise<Bairro[]> {
  await espera(80, 200)
  return [...ler().bairros].sort((a, b) => a.nome.localeCompare(b.nome))
}

export function localDoBairro(nome: string): Local | null {
  const b = ler().bairros.find((x) => x.nome === nome)
  return b ? { lat: b.lat, lng: b.lng, origem: 'bairro', bairro: b.nome } : null
}

/**
 * "Usar minha localização" no modo demonstração: o GPS de verdade estaria longe dos dados de exemplo,
 * então simulamos um ponto perto do centro de Vila Nova (com a mesma precisão de um GPS de celular).
 */
export async function localPorGps(): Promise<Local> {
  await espera(600, 1100)
  const b = ler().bairros.find((x) => x.nome === 'Vila Nova')!
  return { lat: b.lat + 0.0006, lng: b.lng - 0.0004, origem: 'gps', bairro: 'Vila Nova' }
}

// ---------- vitrine (cliente) ----------

export interface FiltroBusca {
  local: Local
  raioKm: number // 1, 2 ou 5 (o banco nunca passa de 5)
  categoria?: Categoria | null
  termo?: string | null
}

/** RF02 + RNF01: vendedores do mais perto ao mais longe, só com bairro e distância arredondada. */
export async function buscarVendedores(f: FiltroBusca): Promise<VendedorBusca[]> {
  await espera(180, 450)
  const e = ler()
  const termo = f.termo ? semAcento(f.termo.trim()) : ''
  const raio = Math.min(f.raioKm, 5)
  const lista = e.vendedores
    .filter((v) => !f.categoria || v.categoria === f.categoria)
    .filter((v) => {
      if (!termo) return true
      const prods = e.produtos.filter((p) => p.vendedor_id === v.id)
      const texto = semAcento([v.nome_loja, v.dono, v.categoria, v.bairro, ...prods.map((p) => p.nome + ' ' + p.descricao)].join(' '))
      return termo.split(/\s+/).every((t) => texto.includes(t))
    })
    .map((v) => paraBusca(e, v, f.local))
    .filter((v) => v.km <= raio)
    .sort((a, b) => a.km - b.km || (b.nota ?? 0) - (a.nota ?? 0))
  if (termo || f.categoria) {
    alterar((est) => registrar(est, 'busca', `Busca ${f.categoria ? `"${f.categoria}"` : `"${f.termo}"`} em até ${raio} km: ${lista.length} vendedor(es), só bairro e distância`))
  }
  return lista
}

/** Produtos em alta perto do cliente (vitrine da tela inicial). */
export async function produtosEmAlta(local: Local, raioKm: number): Promise<(Produto & { loja: string; distancia: string })[]> {
  await espera(150, 350)
  const e = ler()
  const vendidos = new Map<string, number>()
  const limite = Date.now() - 7 * 864e5
  for (const p of e.pedidos) {
    if (p.status === 'recusado' || Date.parse(p.criado_em) < limite) continue
    for (const i of p.itens) vendidos.set(i.produto_id, (vendidos.get(i.produto_id) ?? 0) + i.quantidade)
  }
  return e.produtos
    .filter((p) => p.quantidade > 0)
    .map((p) => {
      const v = e.vendedores.find((x) => x.id === p.vendedor_id)!
      const loc = e.locais.find((l) => l.vendedor_id === p.vendedor_id)
      const km = loc ? arredondarKm(haversineKm(local, loc)) : 99
      return { ...p, loja: v.nome_loja, distancia: textoDistancia(km), km, vendidos: vendidos.get(p.id) ?? 0 }
    })
    .filter((p) => p.km <= Math.min(raioKm, 5))
    .sort((a, b) => b.vendidos - a.vendidos)
    .slice(0, 8)
    .map(({ km: _km, vendidos: _v, ...p }) => p)
}

export async function obterVendedor(id: string, local: Local | null): Promise<VendedorDetalhe> {
  await espera(150, 380)
  const e = ler()
  const v = e.vendedores.find((x) => x.id === id)
  if (!v) throw new ErroApp('Essa loja não existe mais.', 'nao_encontrado')
  const loc = e.locais.find((l) => l.vendedor_id === id)
  return {
    vendedor: { ...v },
    produtos: e.produtos.filter((p) => p.vendedor_id === id).sort((a, b) => Number(b.quantidade > 0) - Number(a.quantidade > 0) || a.nome.localeCompare(b.nome)),
    avaliacoes: e.avaliacoes.filter((a) => a.vendedor_id === id).sort((a, b) => b.criado_em.localeCompare(a.criado_em)),
    nota: notaDe(e, id).nota,
    pedidosEntregues: e.pedidos.filter((p) => p.vendedor_id === id && p.status === 'entregue').length,
    distancia: local && loc ? textoDistancia(haversineKm(local, loc)) : null,
  }
}

// ---------- pedidos (cliente) ----------

export interface NovoPedido {
  vendedor_id: string
  itens: { produto_id: string; quantidade: number }[]
  retirada: Retirada
  observacao: string
}

/** RF03. O preço vem do banco, não do navegador. Fluxo A3: se o estoque acabou, avisa e pede para ajustar. */
export async function criarPedido(d: NovoPedido): Promise<Pedido> {
  await espera(450, 900)
  return alterar((e) => {
    const cliente = eu(e, 'cliente')
    const v = e.vendedores.find((x) => x.id === d.vendedor_id)
    if (!v) throw new ErroApp('Essa loja não existe mais.', 'nao_encontrado')
    if (d.itens.length === 0) throw new ErroApp('Escolha pelo menos um produto.', 'vazio')
    const itens = d.itens.map((i) => {
      const p = e.produtos.find((x) => x.id === i.produto_id && x.vendedor_id === v.id)
      if (!p) throw new ErroApp('Um dos produtos saiu da loja. Volte e escolha de novo.', 'produto')
      if (!Number.isInteger(i.quantidade) || i.quantidade < 1) throw new ErroApp('Quantidade inválida.', 'quantidade')
      if (p.quantidade === 0) throw new ErroApp(`"${p.nome}" acabou de esgotar. Tire ele do pedido para continuar.`, 'esgotado')
      if (i.quantidade > p.quantidade) throw new ErroApp(`${p.quantidade === 1 ? 'Só resta 1' : `Só restam ${p.quantidade}`} de "${p.nome}". Ajuste a quantidade.`, 'esgotado')
      return { produto_id: p.id, nome: p.nome, preco: p.preco, quantidade: i.quantidade }
    })
    const pedido: Pedido = {
      id: novoId('ped'), numero: e.proximoNumero++, cliente_id: cliente.id, cliente_nome: cliente.nome,
      vendedor_id: v.id, vendedor_nome: v.nome_loja, status: 'recebido', itens, total: somar(itens),
      retirada: d.retirada, observacao: d.observacao.trim().slice(0, 200), historico: [{ status: 'recebido', em: agora() }],
      avaliado: false, criado_em: agora(),
    }
    e.pedidos.unshift(pedido)
    const resumo = itens.map((i) => `${i.quantidade} × ${i.nome}`).join(', ')
    notificar(e, { usuario_id: v.id, tipo: 'pedido_novo', titulo: `Pedido novo ${numeroPedido(pedido.numero)}`, texto: `${cliente.nome} pediu ${resumo}.`, link: '/painel/pedidos' })
    registrar(e, 'pedido_criado', `${cliente.nome} fez o pedido ${numeroPedido(pedido.numero)} para ${v.nome_loja} (status Recebido)`)
    return structuredClone(pedido)
  })
}

export async function meusPedidos(): Promise<Pedido[]> {
  await espera(150, 350)
  const e = ler()
  const u = eu(e, 'cliente')
  return e.pedidos.filter((p) => p.cliente_id === u.id).map((p) => structuredClone(p))
}

/** Cliente vê os próprios pedidos; vendedor, os que recebeu. */
export async function obterPedido(id: string): Promise<Pedido & { whatsapp: string }> {
  await espera(120, 300)
  const e = ler()
  const u = eu(e)
  const p = e.pedidos.find((x) => x.id === id)
  if (!p || (p.cliente_id !== u.id && p.vendedor_id !== u.id)) throw new ErroApp('Pedido não encontrado.', 'nao_encontrado')
  const v = e.vendedores.find((x) => x.id === p.vendedor_id)
  return { ...structuredClone(p), whatsapp: v?.whatsapp ?? '' }
}

/** v1.1 "reputação da vila": só quem recebeu o pedido avalia, uma vez. */
export async function avaliarPedido(pedidoId: string, nota: number, comentario: string): Promise<Avaliacao> {
  await espera(300, 600)
  return alterar((e) => {
    const u = eu(e, 'cliente')
    const p = e.pedidos.find((x) => x.id === pedidoId && x.cliente_id === u.id)
    if (!p) throw new ErroApp('Pedido não encontrado.', 'nao_encontrado')
    if (p.status !== 'entregue') throw new ErroApp('Dá para avaliar depois que o pedido for entregue.', 'status')
    if (p.avaliado) throw new ErroApp('Você já avaliou este pedido. Obrigado!', 'repetido')
    const n = Math.min(5, Math.max(1, Math.round(nota)))
    const av: Avaliacao = { id: novoId('av'), vendedor_id: p.vendedor_id, pedido_id: p.id, cliente_nome: u.nome.split(' ')[0], nota: n, comentario: comentario.trim().slice(0, 280), criado_em: agora() }
    e.avaliacoes.unshift(av)
    p.avaliado = true
    notificar(e, { usuario_id: p.vendedor_id, tipo: 'avaliacao', titulo: `Nova avaliação: ${n} de 5`, texto: av.comentario || `${av.cliente_nome} avaliou o pedido ${numeroPedido(p.numero)}.`, link: '/painel' })
    registrar(e, 'avaliacao', `${av.cliente_nome} deu nota ${n} para ${p.vendedor_nome}`)
    return av
  })
}

// ---------- favoritos e notificações ----------

export async function listarFavoritos(local: Local | null): Promise<VendedorBusca[]> {
  await espera(120, 300)
  const e = ler()
  const u = eu(e)
  const ids = e.favoritos.filter((f) => f.usuario_id === u.id).map((f) => f.vendedor_id)
  return e.vendedores.filter((v) => ids.includes(v.id)).map((v) => paraBusca(e, v, local)).sort((a, b) => a.km - b.km)
}

export function ehFavorito(vendedorId: string): boolean {
  const id = usuarioId()
  return ler().favoritos.some((f) => f.usuario_id === id && f.vendedor_id === vendedorId)
}

/** Troca na hora (otimista) e devolve o novo estado. */
export function alternarFavorito(vendedorId: string): boolean {
  return alterar((e) => {
    const u = eu(e)
    const i = e.favoritos.findIndex((f) => f.usuario_id === u.id && f.vendedor_id === vendedorId)
    if (i >= 0) {
      e.favoritos.splice(i, 1)
      return false
    }
    e.favoritos.push({ usuario_id: u.id, vendedor_id: vendedorId })
    return true
  })
}

export function listarNotificacoes(): Notificacao[] {
  const id = usuarioId()
  return ler().notificacoes.filter((n) => n.usuario_id === id).slice(0, 40)
}

export function contarNaoLidas(): number {
  const id = usuarioId()
  return ler().notificacoes.filter((n) => n.usuario_id === id && !n.lida).length
}

export function marcarLidas(ids?: string[]): void {
  alterar((e) => {
    const u = eu(e)
    for (const n of e.notificacoes) if (n.usuario_id === u.id && (!ids || ids.includes(n.id))) n.lida = true
  })
}

// ---------- loja e produtos (vendedor) ----------

export interface MinhaLoja {
  vendedor: Vendedor | null
  endereco: string // só o dono vê
}

export async function minhaLoja(): Promise<MinhaLoja> {
  await espera(120, 300)
  const e = ler()
  const u = eu(e, 'vendedor')
  const v = e.vendedores.find((x) => x.id === u.id) ?? null
  return { vendedor: v ? { ...v } : null, endereco: e.locais.find((l) => l.vendedor_id === u.id)?.endereco ?? '' }
}

export interface DadosLoja {
  nome_loja: string
  bairro: string
  categoria: Categoria
  historia: string
  whatsapp: string // já normalizado (55 + DDD + número)
  horario: string
  endereco: string
  foto_url: string | null
}

/** RF01 (perfil). O endereço vira coordenada aproximada dentro do bairro e nunca sai da tabela protegida. */
export async function salvarLoja(d: DadosLoja): Promise<Vendedor> {
  await espera(400, 800)
  return alterar((e) => {
    const u = eu(e, 'vendedor')
    if (d.nome_loja.trim().length < 3) throw new ErroApp('Dê um nome para a sua loja (pelo menos 3 letras).', 'nome')
    if (!/^[0-9]{12,13}$/.test(d.whatsapp)) throw new ErroApp('Confira o WhatsApp: DDD + número, só com números.', 'whatsapp')
    const b = e.bairros.find((x) => x.nome === d.bairro)
    if (!b) throw new ErroApp('Escolha o seu bairro na lista.', 'bairro')
    const existente = e.vendedores.find((x) => x.id === u.id)
    const v: Vendedor = {
      id: u.id, nome_loja: d.nome_loja.trim(), dono: existente?.dono ?? u.nome.split(' ')[0], bairro: d.bairro, categoria: d.categoria,
      historia: d.historia.trim(), whatsapp: d.whatsapp, foto_url: d.foto_url, horario: d.horario.trim() || 'Combine pelo WhatsApp',
      desde: existente?.desde ?? String(new Date().getFullYear()), criado_em: existente?.criado_em ?? agora(),
    }
    if (existente) Object.assign(existente, v)
    else e.vendedores.push(v)
    const loc = e.locais.find((l) => l.vendedor_id === u.id)
    const ponto = { lat: b.lat + (Math.random() - 0.5) * 0.004, lng: b.lng + (Math.random() - 0.5) * 0.004 }
    if (loc) Object.assign(loc, { endereco: d.endereco.trim(), ...(loc && existente?.bairro === d.bairro ? {} : ponto) })
    else e.locais.push({ vendedor_id: u.id, endereco: d.endereco.trim(), ...ponto })
    u.bairro = d.bairro
    registrar(e, 'loja_salva', `${v.nome_loja} salvou a loja (público vê só "${v.bairro}")`)
    return { ...v }
  })
}

export async function meusProdutos(): Promise<Produto[]> {
  await espera(120, 300)
  const e = ler()
  const u = eu(e, 'vendedor')
  return e.produtos.filter((p) => p.vendedor_id === u.id).sort((a, b) => a.nome.localeCompare(b.nome)).map((p) => ({ ...p }))
}

export async function obterProduto(id: string): Promise<Produto> {
  await espera(100, 250)
  const e = ler()
  const u = eu(e, 'vendedor')
  const p = e.produtos.find((x) => x.id === id && x.vendedor_id === u.id)
  if (!p) throw new ErroApp('Produto não encontrado.', 'nao_encontrado')
  return { ...p }
}

export interface DadosProduto {
  id?: string
  nome: string
  descricao: string
  preco: number
  unidade: string
  categoria: Categoria
  quantidade: number
  foto_url: string | null
}

/** RF01 (produtos). */
export async function salvarProduto(d: DadosProduto): Promise<Produto> {
  await espera(350, 700)
  return alterar((e) => {
    const u = eu(e, 'vendedor')
    if (!e.vendedores.some((v) => v.id === u.id)) throw new ErroApp('Crie sua loja antes de cadastrar produtos.', 'sem_loja')
    if (d.nome.trim().length < 2) throw new ErroApp('Escreva o nome do produto.', 'nome')
    if (!(d.preco > 0) || d.preco > 100000) throw new ErroApp('Confira o preço. Exemplo: 8,00', 'preco')
    if (!Number.isInteger(d.quantidade) || d.quantidade < 0 || d.quantidade > 9999) throw new ErroApp('A quantidade vai de 0 a 9999.', 'quantidade')
    const dados = { nome: d.nome.trim(), descricao: d.descricao.trim(), preco: Math.round(d.preco * 100) / 100, unidade: d.unidade.trim() || 'un', categoria: d.categoria, quantidade: d.quantidade, foto_url: d.foto_url }
    let p: Produto
    if (d.id) {
      const atual = e.produtos.find((x) => x.id === d.id && x.vendedor_id === u.id)
      if (!atual) throw new ErroApp('Produto não encontrado.', 'nao_encontrado')
      Object.assign(atual, dados)
      p = atual
    } else {
      p = { ...dados, id: novoId('p'), vendedor_id: u.id, criado_em: agora() }
      e.produtos.push(p)
    }
    registrar(e, 'produto_salvo', `"${p.nome}" ${d.id ? 'atualizado' : 'cadastrado'}: ${p.quantidade} disponíveis, aparece na busca`)
    return { ...p }
  })
}

export async function excluirProduto(id: string): Promise<void> {
  await espera(250, 500)
  alterar((e) => {
    const u = eu(e, 'vendedor')
    const i = e.produtos.findIndex((x) => x.id === id && x.vendedor_id === u.id)
    if (i < 0) throw new ErroApp('Produto não encontrado.', 'nao_encontrado')
    e.produtos.splice(i, 1)
  })
}

/** Botões −/+ do estoque: muda na hora, sem abrir o formulário. */
export async function ajustarEstoque(id: string, delta: number): Promise<Produto> {
  await espera(60, 160)
  return alterar((e) => {
    const u = eu(e, 'vendedor')
    const p = e.produtos.find((x) => x.id === id && x.vendedor_id === u.id)
    if (!p) throw new ErroApp('Produto não encontrado.', 'nao_encontrado')
    p.quantidade = Math.max(0, Math.min(9999, p.quantidade + delta))
    return { ...p }
  })
}

// ---------- pedidos (vendedor) ----------

export async function pedidosRecebidos(): Promise<Pedido[]> {
  await espera(120, 300)
  const e = ler()
  const u = eu(e, 'vendedor')
  return e.pedidos.filter((p) => p.vendedor_id === u.id).map((p) => structuredClone(p))
}

const PROXIMOS: Record<StatusPedido, StatusPedido[]> = {
  recebido: ['aceito', 'recusado'],
  aceito: ['pronto'],
  pronto: ['entregue'],
  entregue: [],
  recusado: [],
}

/**
 * RF04 + RF05. Ao aceitar, confere e baixa o estoque de todos os itens numa única operação:
 * se faltar qualquer item, nada muda e o erro diz "Produto esgotado" (correção do BUG-001).
 */
export async function atualizarStatus(pedidoId: string, status: StatusPedido): Promise<Pedido> {
  await espera(250, 550)
  try {
    return alterar((e) => {
      const u = eu(e, 'vendedor')
      const p = e.pedidos.find((x) => x.id === pedidoId && x.vendedor_id === u.id)
      if (!p) throw new ErroApp('Pedido não encontrado.', 'nao_encontrado')
      if (!PROXIMOS[p.status].includes(status)) throw new ErroApp(`Esse pedido já está como "${p.status}". Atualize a tela.`, 'status')
      if (status === 'aceito') {
        for (const i of p.itens) {
          const prod = e.produtos.find((x) => x.id === i.produto_id)
          if (!prod || prod.quantidade < i.quantidade) {
            throw new ErroApp(`Produto esgotado: não há "${i.nome}" suficiente para aceitar (tem ${prod?.quantidade ?? 0}, o pedido quer ${i.quantidade}).`, 'esgotado')
          }
        }
        for (const i of p.itens) {
          const prod = e.produtos.find((x) => x.id === i.produto_id)!
          const antes = prod.quantidade
          prod.quantidade -= i.quantidade
          registrar(e, 'estoque_baixou', `Estoque de "${prod.nome}": ${antes} → ${prod.quantidade}${prod.quantidade === 0 ? ' (Esgotado)' : ''}`)
          if (prod.quantidade === 0) notificar(e, { usuario_id: u.id, tipo: 'estoque', titulo: `${prod.nome} esgotou`, texto: 'Ele aparece como "Esgotado" na loja. Toque para repor.', link: '/painel/estoque' })
        }
      }
      p.status = status
      p.historico.push({ status, em: agora() })
      const textos: Record<StatusPedido, string> = {
        recebido: '', aceito: 'Seu pedido foi aceito', pronto: 'Seu pedido está pronto', entregue: 'Pedido entregue', recusado: 'Pedido recusado',
      }
      notificar(e, { usuario_id: p.cliente_id, tipo: 'status', titulo: textos[status], texto: `${p.vendedor_nome}, pedido ${numeroPedido(p.numero)}.`, link: `/pedido/${p.id}` })
      registrar(e, 'status_mudou', `Pedido ${numeroPedido(p.numero)}: ${status}`)
      return structuredClone(p)
    })
  } catch (err) {
    if (err instanceof ErroApp && err.codigo === 'esgotado') {
      alterar((e) => registrar(e, 'esgotado_bloqueado', 'Aceite bloqueado: estoque insuficiente, nada foi baixado (BUG-001 corrigido)'))
    }
    throw err
  }
}

/** v1.1: resumo da semana para o vendedor (backlog item 7). */
export async function resumoVendas(): Promise<ResumoVendas> {
  await espera(150, 350)
  const e = ler()
  const u = eu(e, 'vendedor')
  const meus = e.pedidos.filter((p) => p.vendedor_id === u.id && p.status !== 'recusado' && p.status !== 'recebido')
  const hoje = new Date()
  hoje.setHours(0, 0, 0, 0)
  const diaMs = 864e5
  const dias = Array.from({ length: 7 }, (_, k) => {
    const ini = new Date(hoje.getTime() - (6 - k) * diaMs)
    const fim = ini.getTime() + diaMs
    const doDia = meus.filter((p) => Date.parse(p.criado_em) >= ini.getTime() && Date.parse(p.criado_em) < fim)
    return {
      dia: ini.toISOString().slice(0, 10),
      rotulo: k === 6 ? 'Hoje' : ini.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', ''),
      total: somar(doDia.map((p) => ({ preco: p.total, quantidade: 1 }))),
      pedidos: doDia.length,
    }
  })
  const iniSemana = hoje.getTime() - 6 * diaMs
  const daSemana = meus.filter((p) => Date.parse(p.criado_em) >= iniSemana)
  const anterior = meus.filter((p) => Date.parse(p.criado_em) >= iniSemana - 7 * diaMs && Date.parse(p.criado_em) < iniSemana)
  const totalSemana = somar(daSemana.map((p) => ({ preco: p.total, quantidade: 1 })))
  const porProduto = new Map<string, { nome: string; quantidade: number; total: number }>()
  for (const p of daSemana) for (const i of p.itens) {
    const a = porProduto.get(i.produto_id) ?? { nome: i.nome, quantidade: 0, total: 0 }
    a.quantidade += i.quantidade
    a.total = Math.round((a.total + i.preco * i.quantidade) * 100) / 100
    porProduto.set(i.produto_id, a)
  }
  const antes = new Set(meus.filter((p) => Date.parse(p.criado_em) < iniSemana).map((p) => p.cliente_nome))
  return {
    dias,
    totalSemana,
    pedidosSemana: daSemana.length,
    ticketMedio: daSemana.length ? Math.round((totalSemana / daSemana.length) * 100) / 100 : 0,
    totalSemanaAnterior: somar(anterior.map((p) => ({ preco: p.total, quantidade: 1 }))),
    maisVendidos: [...porProduto.values()].sort((a, b) => b.quantidade - a.quantidade).slice(0, 4),
    clientesNovos: new Set(daSemana.map((p) => p.cliente_nome).filter((n) => !antes.has(n))).size,
  }
}

// ---------- apresentação (painel de demonstração) ----------

export function listarEventos(): Evento[] {
  return ler().eventos
}

export function recomecarDemo(): void {
  recomecar()
}

/** Um vizinho faz um pedido para a vendedora (aparece na hora no painel dela). */
export function simularPedidoDeVizinho(vendedorId = 'v-marta'): Pedido | null {
  return alterar((e) => {
    const v = e.vendedores.find((x) => x.id === vendedorId)
    const disp = e.produtos.filter((p) => p.vendedor_id === vendedorId && p.quantidade > 0)
    if (!v || disp.length === 0) return null
    const nomes = ['Priscila Rocha', 'Diego Araújo', 'Luana Pires', 'Gilberto Sá', 'Márcia Cavalcanti', 'Thiago Moura']
    const nome = nomes[Math.floor(Math.random() * nomes.length)]
    const p = disp[Math.floor(Math.random() * disp.length)]
    const itens = [{ produto_id: p.id, nome: p.nome, preco: p.preco, quantidade: Math.min(p.quantidade, 1 + Math.floor(Math.random() * 2)) }]
    const pedido: Pedido = {
      id: novoId('ped'), numero: e.proximoNumero++, cliente_id: novoId('viz'), cliente_nome: nome, vendedor_id: v.id, vendedor_nome: v.nome_loja,
      status: 'recebido', itens, total: somar(itens), retirada: Math.random() < 0.5 ? 'retirar' : 'entregar', observacao: '',
      historico: [{ status: 'recebido', em: agora() }], avaliado: false, criado_em: agora(),
    }
    e.pedidos.unshift(pedido)
    notificar(e, { usuario_id: v.id, tipo: 'pedido_novo', titulo: `Pedido novo ${numeroPedido(pedido.numero)}`, texto: `${nome} pediu ${itens[0].quantidade} × ${p.nome}.`, link: '/painel/pedidos' })
    registrar(e, 'pedido_criado', `${nome} fez o pedido ${numeroPedido(pedido.numero)} para ${v.nome_loja}`)
    return structuredClone(pedido)
  })
}

/**
 * Cenário do CT06 / BUG-001: dois vizinhos pedem, quase juntos, todo o estoque que resta de um produto.
 * A vendedora tenta aceitar os dois: o primeiro passa, o segundo é bloqueado com "Produto esgotado".
 */
export function simularCorridaUltimaUnidade(vendedorId = 'v-marta'): { produto: string; restam: number } | null {
  return alterar((e) => {
    const v = e.vendedores.find((x) => x.id === vendedorId)
    const candidatos = e.produtos.filter((p) => p.vendedor_id === vendedorId && p.quantidade > 0).sort((a, b) => a.quantidade - b.quantidade)
    const p = candidatos[0]
    if (!v || !p) return null
    for (const nome of ['Bruno Lima', 'Lucas Ferreira']) {
      const itens = [{ produto_id: p.id, nome: p.nome, preco: p.preco, quantidade: p.quantidade }]
      const pedido: Pedido = {
        id: novoId('ped'), numero: e.proximoNumero++, cliente_id: nome === 'Bruno Lima' ? 'c-bruno' : 'c-lucas', cliente_nome: nome,
        vendedor_id: v.id, vendedor_nome: v.nome_loja, status: 'recebido', itens, total: somar(itens), retirada: 'retirar', observacao: '',
        historico: [{ status: 'recebido', em: agora() }], avaliado: false, criado_em: agora(),
      }
      e.pedidos.unshift(pedido)
      notificar(e, { usuario_id: v.id, tipo: 'pedido_novo', titulo: `Pedido novo ${numeroPedido(pedido.numero)}`, texto: `${nome} pediu ${p.quantidade} × ${p.nome}.`, link: '/painel/pedidos' })
    }
    registrar(e, 'pedido_criado', `Dois clientes pediram, ao mesmo tempo, ${p.quantidade === 1 ? 'a última unidade' : `as últimas ${p.quantidade} unidades`} de "${p.nome}"`)
    return { produto: p.nome, restam: p.quantidade }
  })
}

/** Só para os testes: estado novo sem esperar. */
export function _estadoInicialParaTeste(): Estado {
  return gerarSemente()
}
