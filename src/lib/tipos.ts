// Tipos do domínio. Espelham supabase/migrations (backend de produção) e o banco simulado em src/dados/.

export const CATEGORIAS = ['Comida', 'Doces', 'Horta', 'Artesanato', 'Serviços'] as const
export type Categoria = (typeof CATEGORIAS)[number]

export type Papel = 'cliente' | 'vendedor'
export type StatusPedido = 'recebido' | 'aceito' | 'pronto' | 'entregue' | 'recusado'
export const FLUXO_STATUS: StatusPedido[] = ['recebido', 'aceito', 'pronto', 'entregue']

export const ROTULO_STATUS: Record<StatusPedido, string> = {
  recebido: 'Recebido',
  aceito: 'Aceito',
  pronto: 'Pronto',
  entregue: 'Entregue',
  recusado: 'Recusado',
}

// O que cada status significa para o cliente (linguagem simples, RNF04).
export const EXPLICA_STATUS: Record<StatusPedido, string> = {
  recebido: 'O pedido chegou. Falta o vendedor confirmar.',
  aceito: 'Confirmado. Já está sendo preparado.',
  pronto: 'Está pronto. Combine a retirada ou entrega.',
  entregue: 'Entregue. Bom proveito!',
  recusado: 'O vendedor não pôde atender desta vez.',
}

export type Retirada = 'retirar' | 'entregar'

export interface Perfil {
  id: string
  papel: Papel
  nome: string
  email: string
  bairro: string | null
  criado_em: string
}

export interface Bairro {
  nome: string
  lat: number
  lng: number
}

// Perfil público do vendedor: NUNCA tem endereço nem coordenadas (RNF01).
export interface Vendedor {
  id: string
  nome_loja: string
  dono: string // primeiro nome de quem faz ("Dona Marta")
  bairro: string
  categoria: Categoria
  historia: string
  whatsapp: string
  foto_url: string | null // capa da loja
  horario: string // "Seg a sáb, 10h às 14h"
  desde: string // ano em que começou ("2009")
  criado_em: string
}

// Tabela protegida: só o dono vê (no banco simulado, nunca sai da api pública).
export interface VendedorLocal {
  vendedor_id: string
  endereco: string
  lat: number
  lng: number
}

export interface Produto {
  id: string
  vendedor_id: string
  nome: string
  descricao: string
  preco: number
  unidade: string // "un", "pote", "kg", "molho", "serviço"
  categoria: Categoria
  quantidade: number
  foto_url: string | null
  criado_em: string
}

export interface PedidoItem {
  produto_id: string
  nome: string
  preco: number
  quantidade: number
}

export interface PedidoHistorico {
  status: StatusPedido
  em: string
}

export interface Pedido {
  id: string
  numero: number // #0042, para falar com o cliente
  cliente_id: string
  cliente_nome: string
  vendedor_id: string
  vendedor_nome: string
  status: StatusPedido
  itens: PedidoItem[]
  total: number
  retirada: Retirada
  observacao: string
  historico: PedidoHistorico[]
  avaliado: boolean
  criado_em: string
}

export interface Avaliacao {
  id: string
  vendedor_id: string
  pedido_id: string
  cliente_nome: string
  nota: number // 1 a 5
  comentario: string
  criado_em: string
}

export type TipoNotificacao = 'pedido_novo' | 'status' | 'avaliacao' | 'estoque'

export interface Notificacao {
  id: string
  usuario_id: string
  tipo: TipoNotificacao
  titulo: string
  texto: string
  link: string // rota do app
  lida: boolean
  criado_em: string
}

// Resultado da busca (RF02). Só bairro e distância arredondada, nunca lat/lng/endereço.
export interface VendedorBusca {
  id: string
  nome_loja: string
  dono: string
  bairro: string
  categoria: Categoria
  foto_url: string | null
  distancia: string // "~1,5 km"
  km: number // já arredondado a 0,5 km, para ordenar e filtrar
  nota: number | null // média, 1 casa
  avaliacoes: number
  destaques: string[] // até 3 nomes de produto disponíveis
  disponiveis: number // produtos com estoque
}

export interface VendedorDetalhe {
  vendedor: Vendedor
  produtos: Produto[]
  avaliacoes: Avaliacao[]
  nota: number | null
  pedidosEntregues: number
  distancia: string | null // se o cliente informou o local
}

export interface ResumoVendas {
  dias: { dia: string; rotulo: string; total: number; pedidos: number }[] // últimos 7 dias, do mais antigo ao de hoje
  totalSemana: number
  pedidosSemana: number
  ticketMedio: number
  totalSemanaAnterior: number
  maisVendidos: { nome: string; quantidade: number; total: number }[]
  clientesNovos: number // clientes que compraram pela 1ª vez nesta semana
}

// Eventos do roteiro da apresentação (o painel lateral de /apresentacao acende cada requisito).
export type TipoEvento =
  | 'produto_salvo' // RF01
  | 'loja_salva' // RF01
  | 'busca' // RF02 + RNF01
  | 'pedido_criado' // RF03
  | 'status_mudou' // RF04
  | 'estoque_baixou' // RF05
  | 'esgotado_bloqueado' // RF05 / BUG-001 corrigido
  | 'avaliacao' // v1.1

export interface Evento {
  id: string
  tipo: TipoEvento
  texto: string
  em: string
}
