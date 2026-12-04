// Tipos das linhas do banco (espelham supabase/migrations/20261204000001_esquema.sql).

export const CATEGORIAS = ['Comida', 'Doces', 'Horta', 'Artesanato', 'Serviços'] as const
export type Categoria = (typeof CATEGORIAS)[number]

export type Papel = 'cliente' | 'vendedor'
export type StatusPedido = 'recebido' | 'aceito' | 'pronto' | 'entregue' | 'recusado'

export const ROTULO_STATUS: Record<StatusPedido, string> = {
  recebido: 'Recebido',
  aceito: 'Aceito',
  pronto: 'Pronto',
  entregue: 'Entregue',
  recusado: 'Recusado',
}

export interface Perfil {
  id: string
  papel: Papel
  nome: string
  criado_em: string
}

export interface Bairro {
  nome: string
  lat: number
  lng: number
}

export interface Vendedor {
  id: string
  nome_loja: string
  bairro: string
  categoria: Categoria
  historia: string
  whatsapp: string
  foto_url: string | null
  criado_em: string
}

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
  preco: number
  categoria: Categoria
  quantidade: number
  foto_url: string | null
  criado_em: string
}

export interface PedidoItem {
  id: number
  pedido_id: string
  produto_id: string
  nome: string
  preco: number
  quantidade: number
}

export interface PedidoHistorico {
  id: number
  pedido_id: string
  status: StatusPedido
  em: string
}

export interface Pedido {
  id: string
  cliente_id: string
  vendedor_id: string
  status: StatusPedido
  total: number
  criado_em: string
}

// Resposta da RPC buscar_vendedores (nunca traz lat/lng/endereço).
export interface VendedorBusca {
  id: string
  nome_loja: string
  bairro: string
  categoria: Categoria
  foto_url: string | null
  distancia: string
  ordem: number
}
