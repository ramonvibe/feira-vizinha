// Testes do banco contra o Supabase local (npx supabase start + db reset).
// Cada consulta roda "como" um usuário: role authenticated/anon + claims do JWT, então a RLS vale de verdade.
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import pg from 'pg'

const URL = process.env.DATABASE_URL ?? 'postgresql://postgres:postgres@127.0.0.1:54322/postgres'
const JULIA = '22222222-2222-2222-2222-222222222222'
const ANA = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
const BRUNO = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'

const pool = new pg.Pool({ connectionString: URL, max: 6 })
afterAll(() => pool.end())

type Q = (sql: string, params?: unknown[]) => Promise<pg.QueryResult>

/** Abre uma transação, entrega um `como(usuario)` para trocar de identidade, e no fim desfaz (ou confirma). */
async function transacao<T>(fn: (q: Q, como: (id: string | null) => Promise<void>) => Promise<T>, confirmar = false) {
  const c = await pool.connect()
  try {
    await c.query('begin')
    const q: Q = (sql, p) => c.query(sql, p as unknown[])
    const como = async (id: string | null) => {
      await c.query('reset role')
      if (id === 'postgres') return
      await c.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify(id ? { sub: id, role: 'authenticated' } : { role: 'anon' })])
      await c.query(id ? 'set local role authenticated' : 'set local role anon')
    }
    const r = await fn(q, como)
    await c.query(confirmar ? 'commit' : 'rollback')
    return r
  } catch (e) {
    await c.query('rollback')
    throw e
  } finally {
    c.release()
  }
}

async function novoProduto(qtd: number, nome = 'Produto de teste') {
  const r = await pool.query(
    `insert into produtos (vendedor_id, nome, preco, categoria, quantidade) values ($1, $2, 8, 'Doces', $3) returning id`,
    [JULIA, nome, qtd])
  return r.rows[0].id as string
}
const criados: string[] = []
afterAll(async () => {
  await pool.query(`delete from pedidos where id in (select pedido_id from pedido_itens where produto_id = any($1))`, [criados])
  await pool.query(`delete from produtos where id = any($1)`, [criados])
})

beforeAll(async () => {
  const r = await pool.query(`select count(*)::int as n from vendedores`)
  expect(r.rows[0].n, 'rode "npx supabase db reset" para carregar o seed').toBeGreaterThanOrEqual(4)
})

describe('RF02 / RNF01 — busca por proximidade', () => {
  it('CT02: "Doces" em 2 km mostra só 0,5 e 1,2 km, o mais perto primeiro', async () => {
    // centro longe do seed (lat 0, lng 0) para não misturar com a Doces da Júlia
    const linhas = await transacao(async (q, como) => {
      const km = 0.0089932
      for (const [i, dist] of [0.5, 1.2, 3.4].entries()) {
        const id = `cccccccc-0000-0000-0000-00000000000${i}`
        await q(`insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, '{"papel":"vendedor","nome":"T"}')`, [id, `t${i}@feira.test`])
        await q(`insert into vendedores (id, nome_loja, bairro, categoria, whatsapp) values ($1, $2, 'Vila Nova', 'Doces', '5581900000000')`, [id, `Doceria ${dist}`])
        await q(`insert into vendedor_local (vendedor_id, lat, lng) values ($1, $2, 0)`, [id, dist * km])
      }
      await como(null) // anônimo
      return (await q(`select * from buscar_vendedores(0, 0, 2, 'Doces', null)`)).rows
    })
    expect(linhas.map((l) => l.nome_loja)).toEqual(['Doceria 0.5', 'Doceria 1.2'])
    expect(linhas.map((l) => l.distancia)).toEqual(['~0,5 km', '~1 km'])
  })

  it('seed: os 4 vendedores aparecem a ~0,5 / 1 / 1,5 / 3,5 km de Vila Nova em 5 km', async () => {
    const r = await pool.query(`select nome_loja, distancia from buscar_vendedores(-8.05, -34.9, 5)`)
    expect(r.rows.map((l) => l.distancia)).toEqual(['~0,5 km', '~1 km', '~1,5 km', '~3,5 km'])
  })

  it('CT07: a resposta da busca e do perfil não tem rua, número nem lat/lng', async () => {
    const [busca, perfil, local] = await transacao(async (q, como) => {
      await como(ANA)
      return [
        (await q(`select * from buscar_vendedores(-8.05, -34.9, 5, null, 'Júlia')`)).rows,
        (await q(`select * from vendedores where id = $1`, [JULIA])).rows,
        (await q(`select * from vendedor_local`)).rows, // RLS: nada de ninguém
      ]
    })
    const texto = JSON.stringify([busca, perfil])
    expect(Object.keys(busca[0]).sort()).toEqual(['bairro', 'categoria', 'distancia', 'foto_url', 'id', 'nome_loja', 'ordem'])
    expect(texto).not.toMatch(/lat|lng|endereco|Rua Fictícia|-8\.04/)
    expect(local).toHaveLength(0)
    const anon = await transacao(async (q, como) => { await como(null); return (await q(`select * from vendedor_local`)).rows })
    expect(anon).toHaveLength(0)
  })
})

describe('RF03 / RF04 / RF05 — pedido, status e estoque', () => {
  it('CT03 + CT04: pedido de 2 itens nasce "recebido", vendedor vê; vira "pronto" e o cliente vê', async () => {
    const a = await novoProduto(10, 'Teste A'); const b = await novoProduto(10, 'Teste B'); criados.push(a, b)
    await transacao(async (q, como) => {
      await como(ANA)
      const id = (await q(`select criar_pedido($1, $2::jsonb) as id`, [JULIA, JSON.stringify([{ produto_id: a, quantidade: 1 }, { produto_id: b, quantidade: 2 }])])).rows[0].id
      await como(JULIA)
      const visto = (await q(`select status, total from pedidos where id = $1`, [id])).rows[0]
      expect(visto).toEqual({ status: 'recebido', total: '24.00' }) // preço vem do banco: 3 × R$ 8
      await q(`select atualizar_status($1, 'aceito')`, [id])
      await q(`select atualizar_status($1, 'pronto')`, [id])
      await como(ANA)
      expect((await q(`select status from pedidos where id = $1`, [id])).rows[0].status).toBe('pronto')
      const linha = (await q(`select status from pedido_historico where pedido_id = $1 order by id`, [id])).rows.map((r) => r.status)
      expect(linha).toEqual(['recebido', 'aceito', 'pronto'])
      await como(BRUNO) // outro cliente não enxerga
      expect((await q(`select 1 from pedidos where id = $1`, [id])).rows).toHaveLength(0)
    })
  })

  it('CT05: aceitar 3 un. com estoque 10 deixa 7', async () => {
    const p = await novoProduto(10); criados.push(p)
    await transacao(async (q, como) => {
      await como(ANA)
      const id = (await q(`select criar_pedido($1, $2::jsonb) as id`, [JULIA, JSON.stringify([{ produto_id: p, quantidade: 3 }])])).rows[0].id
      await como(JULIA)
      await q(`select atualizar_status($1, 'aceito')`, [id])
      expect((await q(`select quantidade from produtos where id = $1`, [p])).rows[0].quantidade).toBe(7)
    })
  })

  it('cliente não pode mudar status nem pular etapas', async () => {
    const p = await novoProduto(5); criados.push(p)
    await transacao(async (q, como) => {
      await como(ANA)
      const id = (await q(`select criar_pedido($1, $2::jsonb) as id`, [JULIA, JSON.stringify([{ produto_id: p, quantidade: 1 }])])).rows[0].id
      await q('savepoint s')
      await expect(q(`select atualizar_status($1, 'aceito')`, [id])).rejects.toThrow('Pedido não encontrado')
      await q('rollback to savepoint s')
      await como(JULIA)
      await expect(q(`select atualizar_status($1, 'entregue')`, [id])).rejects.toThrow('Não dá para passar')
    })
  })

  it('produto esgotado não pode ser pedido', async () => {
    const p = await novoProduto(0); criados.push(p)
    await expect(transacao(async (q, como) => {
      await como(ANA)
      await q(`select criar_pedido($1, $2::jsonb)`, [JULIA, JSON.stringify([{ produto_id: p, quantidade: 1 }])])
    })).rejects.toThrow('Produto esgotado')
  })

  it('CT06: dois aceites simultâneos da última unidade → só um passa, estoque 0, nunca negativo', async () => {
    const p = await novoProduto(1, 'Última unidade'); criados.push(p)
    const pedir = (cliente: string) => transacao(async (q, como) => {
      await como(cliente)
      return (await q(`select criar_pedido($1, $2::jsonb) as id`, [JULIA, JSON.stringify([{ produto_id: p, quantidade: 1 }])])).rows[0].id as string
    }, true)
    const [p1, p2] = await Promise.all([pedir(ANA), pedir(BRUNO)])

    // o primeiro aceite segura a transação aberta por 300 ms; o segundo chega no meio e fica esperando a trava
    const aceitar = (id: string, espera: number) => transacao(async (q, como) => {
      await como(JULIA)
      await q(`select atualizar_status($1, 'aceito')`, [id])
      await q(`select pg_sleep($1)`, [espera])
    }, true)
    const r = await Promise.allSettled([aceitar(p1, 0.3), new Promise((ok) => setTimeout(ok, 80)).then(() => aceitar(p2, 0))])

    expect(r.filter((x) => x.status === 'fulfilled')).toHaveLength(1)
    const falha = r.find((x) => x.status === 'rejected') as PromiseRejectedResult
    expect(falha.reason.message).toBe('Produto esgotado')
    const final = await pool.query(`select quantidade from produtos where id = $1`, [p])
    expect(final.rows[0].quantidade).toBe(0)
    const status = await pool.query(`select status from pedidos where id = any($1) order by status`, [[p1, p2]])
    expect(status.rows.map((s) => s.status)).toEqual(['aceito', 'recebido'])
  })
})
