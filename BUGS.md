# Registro de defeitos — Feira Vizinha

| ID | Título | Passos | Esperado | Obtido | Severidade | Situação |
|---|---|---|---|---|---|---|
| BUG-01 | Topo quebra em duas linhas no celular | Entrar como cliente em tela de 390 px | Marca, "Meus pedidos", "A+" e "Sair" numa linha só | "Sair" caía para uma segunda linha e o topo ocupava o dobro da altura | Baixa | Corrigido: botões mais compactos e "Pedidos" com `aria-label` "Meus pedidos" |
| BUG-02 | Iniciais erradas no produto sem foto | Abrir o perfil "Doces da Júlia" | Avatar "BC" para "Brigadeiro (cento)" | Mostrava "B(" | Baixa | Corrigido em `iniciais()`, com teste unitário |
| BUG-03 | Quantidade só sobe de 1 em 1 | Cadastrar produto com 50 unidades | Digitar o número | Exigia 49 toques no "+", o que quebra a meta de 2 min (RNF02) | Média | Corrigido: o número virou campo numérico, e o "−"/"+" continuam |
| BUG-04 | CT07 acusava vazamento falso (defeito do teste) | Rodar o E2E CT07 | Checar só os dados de vendedores | O teste pegava `lat`/`lng` da tabela `bairros`, que é o centro público do bairro e não o endereço de ninguém | Baixa | Corrigido no teste; a busca e o perfil continuam verificados |
