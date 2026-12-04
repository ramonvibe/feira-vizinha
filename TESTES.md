# Relatório de testes — Feira Vizinha (MVP)

Execução em 04/12/2026, com a Supabase local (Postgres 17) e o Chromium do Playwright emulando um Pixel 7.

- **Automáticos:** `tests/banco.test.ts` (Vitest, roda como usuário real sob RLS), `src/lib/formato.test.ts` (unitários) e `e2e/fluxos.spec.ts` (Playwright).
- **Total:** 14 testes Vitest e 6 Playwright, todos passando.

## Casos de teste

| ID | Requisito | Como | Resultado obtido | Status |
|---|---|---|---|---|
| CT01 | RF01 | E2E | Vendedora cadastra "Bolo de pote – chocolate", R$ 8,00, Doces, 10 un., com foto. O produto aparece no painel, na busca por nome e no perfil com "R$ 8,00", "10 disponíveis" e a foto vinda do Storage. | Aprovado |
| CT02 | RF02 | Banco | Três docerias a 0,5, 1,2 e 3,4 km, busca "Doces" com raio de 2 km: voltam só "Doceria 0.5" e "Doceria 1.2", nessa ordem, com "~0,5 km" e "~1 km". O seed também confere ~0,5 / ~1 / ~1,5 / ~3,5 km. | Aprovado |
| CT03 | RF03 | Banco e E2E | Pedido de 2 itens nasce "recebido", com total calculado pelo banco (R$ 24,00 = 3 × R$ 8), e aparece no painel da vendedora. Outro cliente não enxerga o pedido. | Aprovado |
| CT04 | RF04 | Banco e E2E | Vendedora aceita e marca "Pronto". O cliente vê "Pronto" em "Meus pedidos", e a linha do tempo registra recebido → aceito → pronto. Cliente não consegue mudar status, e vendedora não pula etapas. | Aprovado |
| CT05 | RF05 | Banco e E2E | Aceitar 3 un. com estoque 10 deixa 7 (banco). No E2E, aceitar 2 de 10 deixa 8. Produto com 0 un. não pode ser pedido ("Produto esgotado"). | Aprovado |
| CT06 | RF05 | Banco (concorrência real, duas conexões) | Dois pedidos da última unidade, aceitos ao mesmo tempo: o 1º trava a linha por 300 ms, e o 2º espera e falha com "Produto esgotado". Estoque final 0; status aceito / recebido. | Aprovado |
| CT07 | RNF01 | Banco e E2E | A resposta da busca só tem `id, nome_loja, bairro, categoria, foto_url, distancia, ordem`. Nenhuma resposta da API vista pelo navegador do cliente (busca, perfil, produtos, pedidos) contém `lat`, `lng`, `endereco` ou "Rua". `vendedor_local` devolve 0 linhas para cliente e para anônimo. | Aprovado |
| CT08 | RNF02 | Manual | Roteiro abaixo. Precisa de 3 a 5 vendedores reais e ainda não foi aplicado. Referência: o robô do CT01 preenche a tela única de cadastro em ~3 s. | Bloqueado |
| CT09 | RNF03 | E2E | Com 3G simulado (562,5 ms de latência e 1,6 Mbps, perfil "Fast 3G" do DevTools), a busca "Horta" mostrou o resultado em **1,33 s**, contando 300 ms de espera da digitação. JS inicial: 147 KB gzip, e as telas do vendedor e a compressão de foto carregam à parte. | Aprovado |
| CT10 | RNF04 | E2E (axe) e manual | O axe-core (WCAG 2 A/AA) nas telas Entrar, Início, Perfil, Meus pedidos, Painel e Cadastro de produto achou **0 violações sérias ou críticas**. Botão "A+" (3 tamanhos de letra), `aria-label`/`label` em todos os controles e `aria-live` nas mensagens. O teste com leitor de tela (TalkBack/NVDA) segue o checklist abaixo e ainda não foi executado. | Aprovado (parte automática) |

### CT08 — Roteiro de usabilidade (cadastro em até 2 min)
1. **Participantes:** 3 a 5 pessoas que vendem algo no bairro, de preferência com pouca experiência com apps, em celular Android simples.
2. **Preparação:** conta de vendedor já criada e loja cadastrada. Cronômetro e folha de anotação.
3. **Tarefa, falada assim:** "Você vende bolo de pote de chocolate a 8 reais e tem 10 hoje. Coloque esse bolo no app, com foto."
4. **Medir:** tempo do toque em "+ Cadastrar produto" até ver o produto no painel. Contar erros e pedidos de ajuda.
5. **Aprovado se:** pelo menos 80% concluem em até 2 min, sem ajuda, e o fluxo não passa de 3 telas (são 2: Painel → Cadastro → Painel).
6. **Ao final:** perguntar "o que foi mais difícil?" e anotar a resposta.

### CT10 — Checklist manual com leitor de tela
- [ ] TalkBack (Android) ou NVDA (Windows): navegar por Entrar → Início → Perfil → Pedido sem olhar a tela.
- [ ] Cada botão é anunciado com o nome da ação ("Adicionar Bolo de pote de chocolate", "Aumentar letra").
- [ ] Os erros ("Produto esgotado") e a confirmação do pedido são lidos sem precisar procurar.
- [ ] Com "A+" no nível máximo, nada fica cortado em tela de 360 px.
- [ ] Lighthouse (aba Acessibilidade) ≥ 90 nas telas Início e Painel.

## Métricas

| Métrica | Valor |
|---|---|
| Cobertura de testes (código) | `src/lib/formato.ts`: 84% das linhas (Vitest/v8). Regras de negócio no banco: as 3 funções (`buscar_vendedores`, `criar_pedido`, `atualizar_status`) e as políticas de RLS de pedidos e de `vendedor_local` são exercitadas. A interface é coberta pelos 6 fluxos E2E, sem medição de linhas. |
| Cobertura de requisitos | 8 de 9 requisitos com teste executado (RF01–RF05, RNF01, RNF03, RNF04) = **89%**. RNF02 depende de usuários reais (CT08). |
| Taxa de aprovação | 9 de 9 casos executados aprovados = **100%**. Sobre o total: 9 de 10 = **90%** (CT08 bloqueado). |
| Defeitos | **4** encontrados (3 do produto e 1 do teste), todos corrigidos. Ver [BUGS.md](BUGS.md). |
