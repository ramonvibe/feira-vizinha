import { describe, expect, it } from 'vitest'
import { iniciais, linkWhats, normalizarWhats, parsePreco, reais, totalCarrinho } from './formato'

describe('formato', () => {
  it('formata reais no padrão brasileiro', () => {
    expect(reais(8).replace(/\s/g, ' ')).toBe('R$ 8,00')
  })
  it('soma o carrinho sem erro de ponto flutuante', () => {
    expect(totalCarrinho([{ preco: 0.1, quantidade: 1 }, { preco: 0.2, quantidade: 1 }])).toBe(0.3)
    expect(totalCarrinho([{ preco: 8, quantidade: 2 }, { preco: 90, quantidade: 1 }])).toBe(106)
  })
  it('entende o preço digitado como no celular', () => {
    expect(parsePreco('8,00')).toBe(8)
    expect(parsePreco('R$ 1.200,50')).toBe(1200.5)
    expect(parsePreco('8.5')).toBe(8.5)
    expect(parsePreco('abc')).toBeNull()
    expect(parsePreco('')).toBeNull()
  })
  it('normaliza WhatsApp com DDD para 55 + número', () => {
    expect(normalizarWhats('(81) 90000-0001')).toBe('5581900000001')
    expect(normalizarWhats('5581900000001')).toBe('5581900000001')
    expect(normalizarWhats('12345')).toBeNull()
  })
  it('monta o link do WhatsApp com a mensagem codificada', () => {
    expect(linkWhats('5581900000002', 'Olá! Pedido #ab12')).toBe('https://wa.me/5581900000002?text=Ol%C3%A1!%20Pedido%20%23ab12')
  })
  it('gera iniciais para o avatar sem foto', () => {
    expect(iniciais('Doces da Júlia')).toBe('DJ')
    expect(iniciais('  ')).toBe('?')
    expect(iniciais('Brigadeiro (cento)')).toBe('BC')
  })
})
