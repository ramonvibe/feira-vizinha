import { expect, test, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const nomeProduto = `Bolo de pote – chocolate ${Date.now().toString().slice(-5)}`

async function entrar(page: Page, email: string) {
  await page.goto('/entrar')
  await page.getByLabel('E-mail').fill(email)
  await page.getByLabel('Senha').fill('feira123')
  await page.locator('form').getByRole('button', { name: 'Entrar' }).click()
  await page.waitForURL((u) => !u.pathname.startsWith('/entrar'))
}

async function escolherVilaNova(page: Page, raio = '2 km') {
  await page.getByLabel('Escolha seu bairro').selectOption({ label: 'Vila Nova' })
  await page.getByRole('button', { name: raio, exact: true }).click()
}

test.describe.serial('fluxo completo vendedor ↔ cliente', () => {
  let vendedor: Page
  let cliente: Page
  const respostasApi: string[] = []

  test.beforeAll(async ({ browser }) => {
    vendedor = await (await browser.newContext()).newPage()
    cliente = await (await browser.newContext()).newPage()
    // CT07: guarda tudo o que a API devolve para o navegador do cliente
    cliente.on('response', async (r) => {
      // bairros fica de fora: é o centro público do bairro, não o endereço de alguém
      if (r.url().includes('/rest/v1/') && !r.url().includes('/rest/v1/bairros')) respostasApi.push(await r.text().catch(() => ''))
    })
    await entrar(vendedor, 'julia@feira.test')
    await entrar(cliente, 'ana@feira.test')
  })

  test('CT01/RF01: vendedora cadastra produto com foto e ele aparece no perfil e na busca', async () => {
    await vendedor.goto('/produto/novo')
    await vendedor.locator('input[type="file"]').setInputFiles('tests/bolo.png')
    await vendedor.getByLabel('Nome do produto').fill(nomeProduto)
    await vendedor.getByLabel('Preço (R$)').fill('8,00')
    await vendedor.getByRole('button', { name: 'Doces', exact: true }).click()
    await vendedor.locator('#quantidade').fill('10')
    await vendedor.getByTestId('salvar-produto').click()
    await vendedor.waitForURL('**/painel')
    await expect(vendedor.getByText(nomeProduto)).toBeVisible()

    await cliente.goto('/')
    await escolherVilaNova(cliente)
    await cliente.getByTestId('busca').fill(nomeProduto)
    await expect(cliente.getByTestId('cartao-vendedor')).toHaveCount(1)
    await cliente.getByTestId('cartao-vendedor').click()
    const item = cliente.locator('li', { hasText: nomeProduto })
    await expect(item).toContainText('R$ 8,00')
    await expect(item).toContainText('10 disponíveis')
    await expect(item.locator('img')).toHaveAttribute('src', /\/storage\/v1\/object\/public\/fotos\//)
  })

  test('CT03/RF03: pedido de 2 itens fica "Recebido" e aparece no painel', async () => {
    const item = cliente.locator('li', { hasText: nomeProduto })
    await item.locator('[data-testid^="btn-mais-"]').click()
    await item.locator('[data-testid^="btn-mais-"]').click()
    await expect(cliente.getByTestId('ver-pedido')).toContainText('2 itens')
    await cliente.getByTestId('ver-pedido').click()
    await cliente.getByTestId('confirmar-pedido').click()
    await expect(cliente.getByText('Pagamento e retirada: combine com o vendedor (Pix ou dinheiro)')).toBeVisible()
    await cliente.goto('/meus-pedidos')
    await expect(cliente.getByTestId('status-pedido').first()).toHaveText(/Recebido/)

    await vendedor.goto('/painel')
    const pedido = vendedor.locator('article, li', { hasText: nomeProduto }).filter({ has: vendedor.getByTestId('btn-aceitar') }).first()
    await expect(pedido.getByTestId('status-pedido')).toHaveText(/Recebido/)
  })

  test('CT04 + CT05: vendedora aceita (estoque 10 → 8) e marca "Pronto"; cliente vê "Pronto"', async () => {
    const pedido = vendedor.locator('article, li', { hasText: nomeProduto }).filter({ has: vendedor.getByTestId('btn-aceitar') }).first()
    await pedido.getByTestId('btn-aceitar').click()
    const aceito = vendedor.locator('article, li', { hasText: nomeProduto }).filter({ has: vendedor.getByTestId('btn-proximo') }).first()
    await expect(aceito.getByTestId('status-pedido')).toHaveText(/Aceito/)
    await expect(vendedor.locator('li', { hasText: nomeProduto }).locator('[data-testid^="estoque-"]').last()).toContainText('8')
    await aceito.getByTestId('btn-proximo').click()
    await expect(aceito.getByTestId('status-pedido')).toHaveText(/Pronto/)

    await cliente.reload()
    await expect(cliente.getByTestId('status-pedido').first()).toHaveText(/Pronto/)
  })

  test('CT07/RNF01: nenhuma resposta da API vista pelo cliente tem endereço ou lat/lng', async () => {
    expect(respostasApi.some((c) => c.includes('distancia')), 'a busca foi capturada').toBe(true)
    expect(respostasApi.some((c) => c.includes('historia')), 'o perfil foi capturado').toBe(true)
    for (const corpo of respostasApi) {
      expect(corpo).not.toMatch(/"lat"|"lng"|endereco|Rua Fictícia/)
    }
  })
})

test('CT09/RNF03: busca responde em até 3 s com rede 3G simulada', async ({ page }) => {
  await page.goto('/')
  await escolherVilaNova(page, '5 km')
  await expect(page.getByTestId('cartao-vendedor').first()).toBeVisible()
  // perfil "Fast 3G" do Lighthouse/DevTools: 562,5 ms de latência, 1,6 Mbps de download
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 562.5, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 })
  const inicio = Date.now()
  await page.getByTestId('busca').fill('Horta')
  await expect(page.getByTestId('cartao-vendedor')).toHaveCount(1)
  const ms = Date.now() - inicio
  console.log(`CT09: busca em 3G levou ${ms} ms (inclui 300 ms de espera da digitação)`)
  expect(ms).toBeLessThan(3000)
})

test('CT10/RNF04: telas principais sem violação grave de acessibilidade (axe)', async ({ page }) => {
  const telas: [string, () => Promise<void>][] = [
    ['entrar', async () => { await page.goto('/entrar') }],
    ['inicio', async () => { await entrar(page, 'ana@feira.test'); await page.goto('/'); await escolherVilaNova(page, '5 km'); await page.getByTestId('cartao-vendedor').first().waitFor() }],
    ['perfil', async () => { await page.getByTestId('cartao-vendedor').nth(1).click(); await page.getByText('Conheça quem faz').waitFor() }],
    ['meus-pedidos', async () => { await page.goto('/meus-pedidos'); await page.waitForLoadState('networkidle') }],
    ['painel', async () => { await page.evaluate(() => localStorage.clear()); await entrar(page, 'julia@feira.test'); await page.waitForLoadState('networkidle') }],
    ['produto', async () => { await page.goto('/produto/novo'); await page.getByLabel('Nome do produto').waitFor() }],
  ]
  const graves: string[] = []
  for (const [nome, abrir] of telas) {
    await abrir()
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
    for (const v of r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical'))
      graves.push(`${nome}: ${v.id} (${v.nodes.length}) ${v.nodes[0]?.target}`)
  }
  expect(graves).toEqual([])
})
