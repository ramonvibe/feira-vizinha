// Testes do banco simulado do modo demonstração (src/dados): as mesmas regras que o Supabase garante
// em produção (RF01–RF05, RNF01, BUG-001), agora rodando no localStorage do navegador.
// O Vitest roda em Node (sem jsdom/happy-dom no projeto), então criamos um localStorage em memória
// ANTES de importar a api (por isso o import dinâmico).
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'

class ArmazenamentoMemoria implements Storage {
  private m = new Map<string, string>()
  get length() {
    return this.m.size
  }
  clear() {
    this.m.clear()
  }
  getItem(k: string) {
    return this.m.has(k) ? this.m.get(k)! : null
  }
  key(i: number) {
    return [...this.m.keys()][i] ?? null
  }
  removeItem(k: string) {
    this.m.delete(k)
  }
  setItem(k: string, v: string) {
    this.m.set(k, String(v))
  }
}
;(globalThis as { localStorage?: Storage }).localStorage = new ArmazenamentoMemoria()

type Api = typeof import('../src/dados/api')
let api: Api
let banco: typeof import('../src/dados/banco')

beforeAll(async () => {
  api = await import('../src/dados/api')
  banco = await import('../src/dados/banco')
})

beforeEach(() => {
  api.recomecarDemo()
  api.sair()
})

const vilaNova = () => api.localDoBairro('Vila Nova')!
const estoque = (id: string) => banco.ler().produtos.find((p) => p.id === id)!.quantidade

/** Espera um ErroApp com o código dado (e devolve o erro para mais conferências). */
async function falhaCom(promessa: Promise<unknown>, codigo: string) {
  try {
    await promessa
  } catch (e) {
    expect(e).toBeInstanceOf(api.ErroApp)
    expect((e as InstanceType<Api['ErroApp']>).codigo).toBe(codigo)
    return e as Error
  }
  throw new Error(`esperava ErroApp "${codigo}", mas deu certo`)
}

async function pedir(apelido: string, vendedor_id: string, itens: [string, number][]) {
  api.entrarComo(apelido)
  return api.criarPedido({ vendedor_id, itens: itens.map(([produto_id, quantidade]) => ({ produto_id, quantidade })), retirada: 'retirar', observacao: '' })
}

describe('ambiente de teste', () => {
  it('a espera artificial da api é zero no Vitest (MODE = test)', async () => {
    expect(import.meta.env.MODE).toBe('test')
    const t0 = performance.now()
    for (let i = 0; i < 20; i++) await api.listarBairros()
    expect(performance.now() - t0).toBeLessThan(400) // com espera real seriam 20 × 80–200 ms
  })
})

describe('CT01/RF01 cadastro de produto', () => {
  it('vendedora cadastra "Bolo de pote – chocolate" e ele aparece no perfil e na busca', async () => {
    expect(api.entrarComo('julia')?.papel).toBe('vendedor')
    const p = await api.salvarProduto({ nome: 'Bolo de pote – chocolate', descricao: 'Chocolate com brigadeiro', preco: 8, unidade: 'pote', categoria: 'Doces', quantidade: 10, foto_url: null })
    expect(p).toMatchObject({ nome: 'Bolo de pote – chocolate', preco: 8, quantidade: 10, vendedor_id: 'v-julia' })

    api.entrarComo('ana')
    const det = await api.obterVendedor('v-julia', vilaNova())
    expect(det.produtos.find((x) => x.id === p.id)).toMatchObject({ preco: 8, quantidade: 10, categoria: 'Doces' })

    const achados = await api.buscarVendedores({ local: vilaNova(), raioKm: 2, termo: 'Bolo de pote – chocolate' })
    expect(achados.map((v) => v.id)).toContain('v-julia')
    expect(api.listarEventos().some((e) => e.tipo === 'produto_salvo')).toBe(true)
  })

  it('recusa preço e quantidade inválidos com frase que diz como corrigir', async () => {
    api.entrarComo('julia')
    const base = { nome: 'Bolo', descricao: '', unidade: 'pote', categoria: 'Doces' as const, foto_url: null }
    await falhaCom(api.salvarProduto({ ...base, preco: 0, quantidade: 1 }), 'preco')
    await falhaCom(api.salvarProduto({ ...base, preco: 8, quantidade: -1 }), 'quantidade')
  })
})

describe('CT02/RF02 busca por proximidade', () => {
  it('cliente em Vila Nova busca "Doces" em até 2 km: só quem está no raio, do mais perto ao mais longe', async () => {
    api.entrarComo('ana')
    const r2 = await api.buscarVendedores({ local: vilaNova(), raioKm: 2, categoria: 'Doces' })
    expect(r2.length).toBeGreaterThan(0)
    expect(r2.every((v) => v.categoria === 'Doces' && v.km <= 2)).toBe(true)
    expect(r2.map((v) => v.km)).toEqual([...r2.map((v) => v.km)].sort((a, b) => a - b))
    expect(r2.map((v) => v.id)).toEqual(['v-julia', 'v-lourdes']) // ~1 km e ~2 km

    // Com raio 1 km, a Dona Lourdes (~2 km, Jardim das Mangueiras) fica de fora.
    const r1 = await api.buscarVendedores({ local: vilaNova(), raioKm: 1, categoria: 'Doces' })
    expect(r1.map((v) => v.id)).toEqual(['v-julia'])

    // O banco nunca passa de 5 km, mesmo que peçam mais.
    const r50 = await api.buscarVendedores({ local: vilaNova(), raioKm: 50 })
    expect(r50.every((v) => v.km <= 5)).toBe(true)
  })
})

describe('CT03/RF03 fazer pedido', () => {
  it('pedido de 2 bolos: status recebido, total com o preço do banco, aparece para a vendedora', async () => {
    api.entrarComo('ana')
    // Um navegador adulterado até poderia mandar "preco", mas a api ignora: o preço vem do banco.
    const itens = [{ produto_id: 'p-bolo-pote-chocolate', quantidade: 2, preco: 0.01 }] as { produto_id: string; quantidade: number }[]
    const pedido = await api.criarPedido({ vendedor_id: 'v-julia', itens, retirada: 'retirar', observacao: 'Sem granulado' })
    const precoBanco = banco.ler().produtos.find((p) => p.id === 'p-bolo-pote-chocolate')!.preco
    expect(pedido.status).toBe('recebido')
    expect(pedido.total).toBe(precoBanco * 2)
    expect(pedido.total).toBe(16)
    expect(pedido.itens[0].preco).toBe(precoBanco)

    api.entrarComo('julia')
    const recebidos = await api.pedidosRecebidos()
    expect(recebidos.find((p) => p.id === pedido.id)).toMatchObject({ status: 'recebido', cliente_nome: 'Ana Souza', total: 16 })
    // pedir não mexe no estoque; só o aceite baixa (RF05)
    expect(estoque('p-bolo-pote-chocolate')).toBe(9)
  })

  it('não deixa pedir mais do que tem (fluxo A3)', async () => {
    await falhaCom(pedir('ana', 'v-julia', [['p-bolo-pote-ninho', 2]]), 'esgotado')
    await falhaCom(pedir('ana', 'v-julia', [['p-brigadeiro', 1]]), 'esgotado')
  })
})

describe('CT04/RF04 status do pedido', () => {
  it('vendedora marca pronto e a cliente vê; transição inválida dá erro', async () => {
    const pedido = await pedir('ana', 'v-julia', [['p-bolo-pote-chocolate', 1]])
    api.entrarComo('julia')
    await api.atualizarStatus(pedido.id, 'aceito')
    await api.atualizarStatus(pedido.id, 'pronto')

    api.entrarComo('ana')
    const visto = await api.obterPedido(pedido.id)
    expect(visto.status).toBe('pronto')
    expect(visto.historico.map((h) => h.status)).toEqual(['recebido', 'aceito', 'pronto'])

    api.entrarComo('julia')
    await falhaCom(api.atualizarStatus(pedido.id, 'recebido'), 'status') // pronto → recebido
    await api.atualizarStatus(pedido.id, 'entregue')
    await falhaCom(api.atualizarStatus(pedido.id, 'aceito'), 'status') // entregue → aceito
    expect(estoque('p-bolo-pote-chocolate')).toBe(8) // baixou uma vez só
  })
})

describe('CT05/RF05 baixa automática de estoque', () => {
  it('aceitar pedido de 3 com estoque 10 deixa 7', async () => {
    expect(estoque('p-tomate')).toBe(10)
    const pedido = await pedir('ana', 'v-antonio', [['p-tomate', 3]])
    expect(estoque('p-tomate')).toBe(10)
    api.entrarComo('antonio')
    await api.atualizarStatus(pedido.id, 'aceito')
    expect(estoque('p-tomate')).toBe(7)
    expect(api.listarEventos().some((e) => e.tipo === 'estoque_baixou' && e.texto.includes('10 → 7'))).toBe(true)
  })

  it('recusar não mexe no estoque', async () => {
    const pedido = await pedir('ana', 'v-antonio', [['p-tomate', 3]])
    api.entrarComo('antonio')
    await api.atualizarStatus(pedido.id, 'recusado')
    expect(estoque('p-tomate')).toBe(10)
  })
})

describe('CT06/RF05 BUG-001: corrida pela última unidade', () => {
  it('dois pedidos da última feijoada: o 1º aceite passa, o 2º é bloqueado e o estoque nunca fica negativo', async () => {
    expect(estoque('p-feijoada')).toBe(1)
    const a = await pedir('ana', 'v-marta', [['p-feijoada', 1]])
    const b = await pedir('bruno', 'v-marta', [['p-feijoada', 1]])

    api.entrarComo('marta')
    await api.atualizarStatus(a.id, 'aceito')
    const erro = await falhaCom(api.atualizarStatus(b.id, 'aceito'), 'esgotado')
    expect(erro.message).toMatch(/Produto esgotado/)
    expect(estoque('p-feijoada')).toBe(0)
    expect((await api.obterPedido(b.id)).status).toBe('recebido') // segue esperando: dá para recusar
    expect(api.listarEventos()[0].tipo).toBe('esgotado_bloqueado')
  })

  it('pedido com 2 itens em que um falta: nada é baixado (nem o item que tinha)', async () => {
    const frangoAntes = estoque('p-marmita-frango')
    const soFeijoada = await pedir('ana', 'v-marta', [['p-feijoada', 1]])
    const misto = await pedir('bruno', 'v-marta', [['p-marmita-frango', 2], ['p-feijoada', 1]])

    api.entrarComo('marta')
    await api.atualizarStatus(soFeijoada.id, 'aceito')
    await falhaCom(api.atualizarStatus(misto.id, 'aceito'), 'esgotado')
    expect(estoque('p-marmita-frango')).toBe(frangoAntes)
    expect(estoque('p-feijoada')).toBe(0)
  })

  it('simularCorridaUltimaUnidade cria os dois pedidos da apresentação e o mesmo bloqueio acontece', async () => {
    const r = api.simularCorridaUltimaUnidade()
    expect(r).toEqual({ produto: 'Feijoada no pote (sábado)', restam: 1 })
    api.entrarComo('marta')
    const [segundo, primeiro] = (await api.pedidosRecebidos()).filter((p) => p.itens[0].produto_id === 'p-feijoada' && p.status === 'recebido')
    await api.atualizarStatus(primeiro.id, 'aceito')
    await falhaCom(api.atualizarStatus(segundo.id, 'aceito'), 'esgotado')
    expect(estoque('p-feijoada')).toBe(0)
  })
})

describe('CT07/RNF01 endereço protegido', () => {
  it('nada que o cliente recebe tem coordenada ou endereço; distância arredondada a 0,5 km', async () => {
    api.entrarComo('marta')
    const enderecoMarta = (await api.minhaLoja()).endereco
    expect(enderecoMarta.length).toBeGreaterThan(5) // a dona vê o próprio endereço

    api.entrarComo('ana')
    const local = vilaNova()
    const busca = await api.buscarVendedores({ local, raioKm: 5 })
    const respostas: unknown[] = [
      busca,
      await api.buscarVendedores({ local, raioKm: 5, termo: 'marmita' }),
      await api.produtosEmAlta(local, 5),
      await api.listarFavoritos(local),
      ...(await Promise.all(busca.map((v) => api.obterVendedor(v.id, local)))),
      await api.obterVendedor('v-marta', null),
    ]
    const json = JSON.stringify(respostas)
    expect(json).not.toMatch(/"(lat|lng|endereco|latitude|longitude)"\s*:/)
    expect(json).not.toContain(enderecoMarta)
    for (const l of banco.ler().locais) {
      expect(json).not.toContain(String(l.lat))
      expect(json).not.toContain(l.endereco)
    }

    expect(busca.length).toBeGreaterThan(3)
    for (const v of busca) {
      expect(Number.isInteger(v.km * 2)).toBe(true)
      expect(v.km).toBeGreaterThanOrEqual(0.5)
      expect(v.distancia).toMatch(/^~\d+(,5)? km$/)
    }
    expect(api.arredondarKm(1.26)).toBe(1.5)
    expect(api.arredondarKm(0.1)).toBe(0.5)
    expect(api.textoDistancia(1.74)).toBe('~1,5 km')
  })
})

describe('segurança (cada um só mexe no que é seu)', () => {
  it('cliente não consegue mudar status de pedido', async () => {
    const pedido = await pedir('ana', 'v-julia', [['p-bolo-pote-chocolate', 1]])
    await falhaCom(api.atualizarStatus(pedido.id, 'aceito'), 'papel')
    expect(estoque('p-bolo-pote-chocolate')).toBe(9)
  })

  it('vendedor não vê nem mexe em pedido de outro vendedor', async () => {
    const pedido = await pedir('ana', 'v-julia', [['p-bolo-pote-chocolate', 1]])
    api.entrarComo('marta')
    await falhaCom(api.obterPedido(pedido.id), 'nao_encontrado')
    await falhaCom(api.atualizarStatus(pedido.id, 'aceito'), 'nao_encontrado')
    expect((await api.pedidosRecebidos()).some((p) => p.id === pedido.id)).toBe(false)
    // e outra cliente também não vê
    api.entrarComo('bruno')
    await falhaCom(api.obterPedido(pedido.id), 'nao_encontrado')
  })

  it('vendedor não altera produto de outro vendedor', async () => {
    api.entrarComo('marta')
    await falhaCom(api.ajustarEstoque('p-bolo-pote-chocolate', 50), 'nao_encontrado')
    await falhaCom(api.salvarProduto({ id: 'p-bolo-pote-chocolate', nome: 'Bolo trocado', descricao: '', preco: 1, unidade: 'un', categoria: 'Doces', quantidade: 1, foto_url: null }), 'nao_encontrado')
    expect(estoque('p-bolo-pote-chocolate')).toBe(9)
  })

  it('sem login, nada de pedido', async () => {
    api.sair()
    await falhaCom(api.criarPedido({ vendedor_id: 'v-julia', itens: [{ produto_id: 'p-bolo-pote-chocolate', quantidade: 1 }], retirada: 'retirar', observacao: '' }), 'sessao')
  })

  it('avaliar só pedido entregue, e uma vez', async () => {
    const pedido = await pedir('ana', 'v-julia', [['p-bolo-pote-chocolate', 1]])
    await falhaCom(api.avaliarPedido(pedido.id, 5, 'Ótimo'), 'status')

    api.entrarComo('julia')
    for (const s of ['aceito', 'pronto', 'entregue'] as const) await api.atualizarStatus(pedido.id, s)

    api.entrarComo('bruno')
    await falhaCom(api.avaliarPedido(pedido.id, 5, 'Não fui eu'), 'nao_encontrado')

    api.entrarComo('ana')
    const av = await api.avaliarPedido(pedido.id, 5, 'Bolo molhadinho')
    expect(av).toMatchObject({ vendedor_id: 'v-julia', nota: 5, cliente_nome: 'Ana' })
    await falhaCom(api.avaliarPedido(pedido.id, 4, 'De novo'), 'repetido')
    expect(api.listarEventos()[0].tipo).toBe('avaliacao')
  })
})
