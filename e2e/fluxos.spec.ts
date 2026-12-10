// Testes de ponta a ponta do modo demonstração (banco simulado no localStorage, sem backend).
// Cliente e vendedora ficam em DUAS ABAS DO MESMO CONTEXTO do navegador: contextos diferentes não dividem
// o localStorage, e é ele que faz o papel do banco (o evento "storage" leva o pedido de uma aba para a outra,
// como os dois celulares da página /apresentacao).
import { expect, test, type BrowserContext, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const CLIENTE = '/?janela=cliente&como=ana'
const VENDEDORA = '/painel/pedidos?janela=vendedor&como=marta'

/** Abre um contexto limpo (banco de exemplo novo) com o movimento reduzido: o axe não lê tela no meio da animação. */
async function novoContexto(browser: import('@playwright/test').Browser, opcoes: Parameters<typeof browser.newContext>[0] = {}) {
  return browser.newContext({ reducedMotion: 'reduce', ...opcoes })
}

async function escolherVilaNova(page: Page) {
  await page.getByRole('list', { name: 'Bairros atendidos' }).getByRole('button', { name: /Vila Nova/ }).click()
  await expect(page.getByRole('heading', { name: /O que tem de bom em Vila Nova/ })).toBeVisible()
}

test.describe.serial('fluxo cliente ↔ vendedora (RF02 → RF03 → RF04/RF05)', () => {
  let ctx: BrowserContext
  let cliente: Page
  let vendedora: Page
  let numero = ''

  test.beforeAll(async ({ browser }) => {
    ctx = await novoContexto(browser)
    cliente = await ctx.newPage()
    vendedora = await ctx.newPage()
  })
  test.afterAll(() => ctx.close())

  test('CT02/RF02 + CT03/RF03: Ana escolhe Vila Nova, busca, abre a Dona Marta e faz o pedido', async () => {
    // A vendedora já está com a tela de pedidos aberta: o pedido tem que chegar sem recarregar.
    await vendedora.goto(VENDEDORA)
    await expect(vendedora.getByRole('heading', { name: 'Pedidos', exact: true })).toBeVisible()

    await cliente.goto(CLIENTE)
    await escolherVilaNova(cliente)
    await cliente.getByTestId('busca').fill('marmita')
    const loja = cliente.getByTestId('cartao-vendedor').filter({ hasText: 'Marmitas da Dona Marta' })
    await expect(loja).toBeVisible()
    // RNF01: só bairro e distância aproximada no cartão
    await expect(loja.getByTestId('distancia')).toHaveText(/^~\d+(,5)? km$/)
    await loja.click()

    await cliente.getByRole('button', { name: 'Adicionar Marmita de frango com legumes à sacola' }).click()
    await cliente.getByRole('link', { name: /Ver sacola/ }).click()
    await cliente.getByRole('button', { name: /Fazer pedido · R\$\s?18,00/ }).click()
    await cliente.waitForURL(/\/pedido\//)
    await expect(cliente.getByTestId('status-pedido').first()).toHaveText('Recebido')
    numero = (await cliente.getByText(/#\d{4}/).first().textContent())!.match(/#\d{4}/)![0]
  })

  test('CT04/RF04 + CT05/RF05: Dona Marta vê o pedido chegar e aceita; Ana vê "Aceito" na hora', async () => {
    const pedido = vendedora.getByRole('article').filter({ hasText: numero })
    await expect(pedido).toBeVisible()
    await expect(pedido).toContainText('Ana Souza')
    await expect(pedido).toContainText('Marmita de frango com legumes')
    await pedido.getByTestId('btn-aceitar').click()
    await expect(pedido.getByTestId('status-pedido')).toHaveText('Aceito')

    await expect(cliente.getByTestId('status-pedido').first()).toHaveText('Aceito')
  })
})

test('apresentação: dois celulares, roteiro acende e cena de pedido chega na vendedora', async ({ browser }) => {
  const ctx = await novoContexto(browser, { viewport: { width: 1600, height: 900 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 })
  const page = await ctx.newPage()
  await page.goto('/apresentacao')
  await expect(page.getByRole('heading', { name: 'Feira Vizinha', level: 1 })).toBeVisible()
  await expect(page.frameLocator('iframe[title^="Celular da cliente Ana"]').getByRole('heading', { name: /Vila Nova/ })).toBeVisible()
  const painelMarta = page.frameLocator('iframe[title^="Celular da vendedora Dona Marta"]')
  await expect(painelMarta.getByRole('heading', { name: /Dona Marta/ }).first()).toBeVisible()

  const roteiro = page.getByRole('complementary', { name: 'Roteiro da demonstração' })
  await expect(roteiro.getByText('0 de 8 feitos')).toBeVisible()
  await roteiro.getByRole('button', { name: /Chegar pedido de um vizinho/ }).click()
  await expect(roteiro.getByText('1 de 8 feitos')).toBeVisible()
  await expect(roteiro.getByRole('log')).toContainText('fez o pedido')

  // recomeçar pede confirmação e zera o roteiro
  await roteiro.getByRole('button', { name: 'Recomeçar demonstração' }).click()
  await roteiro.getByRole('button', { name: 'Sim, recomeçar' }).click()
  await expect(roteiro.getByText('0 de 8 feitos')).toBeVisible()
  await ctx.close()
})

test('CT10/RNF04: telas principais sem violação séria ou crítica de acessibilidade (axe)', async ({ browser }) => {
  const ctx = await novoContexto(browser)
  const page = await ctx.newPage()
  const graves: string[] = []
  async function conferir(nome: string, aba: Page = page) {
    const r = await new AxeBuilder({ page: aba }).withTags(['wcag2a', 'wcag2aa']).analyze()
    for (const v of r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical'))
      graves.push(`${nome}: ${v.id} (${v.nodes.length}) ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(' | ')}`)
  }

  await page.goto('/entrar')
  await page.getByRole('heading', { level: 1 }).first().waitFor()
  await conferir('entrar')

  await page.goto(CLIENTE)
  await escolherVilaNova(page)
  await page.getByTestId('cartao-vendedor').first().waitFor()
  await conferir('inicio')

  await page.getByTestId('cartao-vendedor').filter({ hasText: 'Marmitas da Dona Marta' }).click()
  await page.getByRole('button', { name: /^Adicionar Marmita de frango/ }).waitFor()
  await conferir('loja')

  await page.getByRole('button', { name: /^Adicionar Marmita de frango/ }).click()
  await page.getByRole('link', { name: /Ver sacola/ }).click()
  await page.getByRole('button', { name: /Fazer pedido/ }).waitFor()
  await conferir('sacola')

  await page.getByRole('button', { name: /Fazer pedido/ }).click()
  await page.waitForURL(/\/pedido\//)
  await page.getByTestId('status-pedido').first().waitFor()
  await conferir('pedido')

  const vend = await ctx.newPage()
  await vend.goto('/painel?janela=vendedor&como=marta')
  await vend.getByRole('heading', { name: /Dona Marta/ }).first().waitFor()
  for (const [nome, rota, espera] of [
    ['painel', '/painel', /Dona Marta/],
    ['pedidos', '/painel/pedidos', /^Pedidos$/],
    ['estoque', '/painel/estoque', /Estoque/],
  ] as const) {
    await vend.goto(rota)
    await vend.getByRole('heading', { name: espera }).first().waitFor()
    await conferir(nome, vend)
  }
  await ctx.close()
  expect(graves).toEqual([])
})
