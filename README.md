# Feira Vizinha

<p align="center"><img src="docs/img/demonstracao.webp" alt="Modo demonstração: celular da cliente e celular da vendedora lado a lado, ligados no mesmo banco" width="100%"></p>

*EN:* A neighborhood marketplace on your phone. Customers find home cooks, bakers, growers and crafters within 1, 2 or 5 km, place an order and track it; sellers accept it and stock goes down automatically. Built as a Software Engineering capstone, with a demo mode that runs with no database (`npm run dev`).

Marketplace local inspirado nas feiras das vilas medievais. Conecta pequenos produtores informais de um bairro (marmitas, doces, hortaliças, artesanato, costura) a clientes que moram perto. Projeto da disciplina de Engenharia de Software, Sistemas de Informação, 2º período.

- **Cliente:** escolhe o bairro ou usa o GPS, busca por categoria ou palavra, vê os vendedores do mais perto ao mais longe (raio de 1, 2 ou 5 km), abre "Conheça quem faz", monta o pedido e acompanha o status em "Meus pedidos".
- **Vendedor:** cadastra a loja e os produtos (com foto), recebe pedidos e muda o status: recebido → aceito → pronto → entregue, ou recusado. O estoque baixa sozinho quando ele aceita.
- **Versão 1.1:** avaliações dos clientes ("reputação da vila"), favoritos, avisos e resumo de vendas da semana para o vendedor.
- **Fora do escopo:** pagamento, entrega e chat. O contato é feito pelo botão "Falar no WhatsApp".

**Stack:** React, Vite, TypeScript, Tailwind v4 e PWA, com Supabase (Auth, Postgres, Storage e RLS). Testes com Vitest e Playwright.

## Rodar o modo demonstração (sem Docker, sem banco)

Precisa do [Node.js](https://nodejs.org) 20 ou mais novo.

```bash
git clone https://github.com/ramonvibe/feira-vizinha.git
cd feira-vizinha
npm install
npm run dev          # http://localhost:5173
```

- **App:** `http://localhost:5173` (abra no celular ou em janela estreita). Contas de teste, senha `feira123`:
  clientes `ana@`, `bruno@`, `lucas@`, `rita@feira.test`; vendedores `marta@`, `julia@`, `antonio@feira.test` (e outros).
  A tela "Entrar" tem atalhos "Entrar como Ana" e "Entrar como Dona Marta".
- **Apresentação:** `http://localhost:5173/apresentacao` mostra dois celulares lado a lado (cliente e vendedora)
  e um painel com o roteiro dos requisitos, que acende conforme cada um acontece. Botões para simular um pedido
  de vizinho, a corrida pela última unidade (CT06/BUG-001) e recomeçar.
- Os dados ficam no `localStorage` do navegador (`src/dados/`): um banco simulado que aplica as mesmas regras
  das funções do Supabase (estoque atômico, preço vindo do banco, endereço nunca devolvido) e sincroniza as abas
  e os dois celulares em tempo real. Todos os dados são fictícios. Fotos: Wikimedia Commons (`public/fotos/CREDITOS.md`).

O backend de produção (Supabase: Auth, Postgres com RLS, Storage) continua documentado abaixo e em `supabase/`.

## Onde está cada regra importante

| Regra | Onde |
|---|---|
| RNF01: coordenadas nunca chegam ao cliente | tabela `vendedor_local`, cuja RLS só deixa o dono ler; RPC `buscar_vendedores`, que calcula a distância (Haversine) no banco e devolve só o bairro e "~X km" arredondado a 0,5 km (`supabase/migrations/…_esquema.sql`) |
| RF05: estoque atômico | `atualizar_status` (`…_pedidos_estoque.sql`) faz `UPDATE … WHERE quantidade >= pedida` dentro de uma transação e falha com "Produto esgotado". O `CHECK (quantidade >= 0)` impede estoque negativo |
| Preço confiável | `criar_pedido` usa o preço do banco, não o que vem do navegador |
| Fotos leves (RNF03) | `src/lib/foto.ts` redimensiona a foto no celular para 800 px e WebP de até 200 KB |

## Backend de produção: rodar com Supabase local (precisa de Docker)

```bash
npm install
npm run db:start      # sobe a Supabase local; mostra a API_URL e a ANON_KEY
cp .env.example .env  # cole a ANON_KEY em VITE_SUPABASE_ANON_KEY
npm run db:reset      # aplica as migrations e o seed
npm run dev           # http://localhost:5173
```

Contas de teste (todas fictícias, senha `feira123`):
- Clientes: `ana@feira.test` e `bruno@feira.test`
- Vendedores: `marta@`, `julia@`, `antonio@` e `rita@feira.test`

Para ver as distâncias do seed, escolha o bairro **Vila Nova**: os vendedores ficam a ~0,5, ~1, ~1,5 e ~3,5 km.

## Criar o projeto no Supabase (nuvem, plano gratuito)

1. Crie um projeto em [supabase.com](https://supabase.com).
2. Em **Authentication → Sign In / Providers → Email**, desligue **Confirm email**, para a apresentação. Em **URL Configuration**, ponha a URL do deploy.
3. Rode as migrations de uma destas duas formas:
   - **SQL Editor:** cole e rode, em ordem, `supabase/migrations/20261204000001_esquema.sql` e `20261204000002_pedidos_estoque.sql`. Depois rode `supabase/seed.sql`.
   - **CLI:** `npx supabase link --project-ref <ref>`, depois `npx supabase db push --include-seed`.
4. Em **Project Settings → API**, copie a URL e a chave `anon` para o `.env`:
   ```
   VITE_SUPABASE_URL=https://<ref>.supabase.co
   VITE_SUPABASE_ANON_KEY=<anon key>
   ```

## Testes

```bash
npm test          # Vitest: regras do modo demonstração (CT01–CT07, BUG-001, privacidade, segurança) e formatação
npm run test:e2e  # Playwright: fluxo cliente ↔ vendedora e acessibilidade (axe)
```

Os testes contra o Supabase local ficam em `tests/supabase/` (precisam do `db:start` + `db:reset`).
Os resultados estão em [TESTES.md](TESTES.md) e os defeitos encontrados em [BUGS.md](BUGS.md).

## Deploy gratuito

**Vercel:**
1. Importe o repositório. O framework detectado é Vite.
2. Adicione as variáveis `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.
3. Faça o deploy. O `vercel.json` já redireciona as rotas para o `index.html`.

**Netlify:**
1. Build `npm run build`, pasta `dist`.
2. Adicione as mesmas variáveis.
3. O `public/_redirects` cuida das rotas.

Depois do deploy, abra o site no celular e use **"Adicionar à tela inicial"** para instalar como app (PWA).
