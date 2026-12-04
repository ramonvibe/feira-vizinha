-- Dados de exemplo — TODOS fictícios. Senha de todos: feira123
-- Ponto central (cliente em Vila Nova): -8.0500, -34.9000. Vendedores ao norte, a 0,5 / 1 / 1,5 / 3,4 km.
-- 1 km de latitude ≈ 0.0089932°.

insert into public.bairros (nome, lat, lng) values
  ('Vila Nova',     -8.0500, -34.9000),
  ('Alto da Feira', -8.0365, -34.9000),
  ('Morada do Sol', -8.0194, -34.9000);

-- usuários (o gatilho ao_criar_usuario cria os perfis a partir do raw_user_meta_data)
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, email_change, email_change_token_new, recovery_token)
select '00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated', u.email,
  extensions.crypt('feira123', extensions.gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}', jsonb_build_object('nome', u.nome, 'papel', u.papel),
  now(), now(), '', '', '', ''
from (values
  ('11111111-1111-1111-1111-111111111111'::uuid, 'marta@feira.test',   'Marta',   'vendedor'),
  ('22222222-2222-2222-2222-222222222222'::uuid, 'julia@feira.test',   'Júlia',   'vendedor'),
  ('33333333-3333-3333-3333-333333333333'::uuid, 'antonio@feira.test', 'Antônio', 'vendedor'),
  ('44444444-4444-4444-4444-444444444444'::uuid, 'rita@feira.test',    'Rita',    'vendedor'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'::uuid, 'ana@feira.test',     'Ana Cliente',   'cliente'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'::uuid, 'bruno@feira.test',   'Bruno Cliente', 'cliente')
) as u(id, email, nome, papel);

insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), id, id::text, jsonb_build_object('sub', id::text, 'email', email), 'email', now(), now(), now()
from auth.users where email like '%@feira.test';

insert into public.vendedores (id, nome_loja, bairro, categoria, historia, whatsapp) values
  ('11111111-1111-1111-1111-111111111111', 'Marmitas da Marta', 'Vila Nova', 'Comida',
   'Cozinho desde menina com a minha avó. Marmita caseira, feita no dia, com tempero de casa.', '5581900000001'),
  ('22222222-2222-2222-2222-222222222222', 'Doces da Júlia', 'Vila Nova', 'Doces',
   'Comecei vendendo bolo de pote na porta da escola. Hoje faço encomendas para festas do bairro.', '5581900000002'),
  ('33333333-3333-3333-3333-333333333333', 'Horta do Seu Antônio', 'Alto da Feira', 'Horta',
   'Planto no quintal sem veneno. Colho de manhã e entrego fresquinho.', '5581900000003'),
  ('44444444-4444-4444-4444-444444444444', 'Costura da Rita', 'Morada do Sol', 'Serviços',
   'Faço barra, ajuste e conserto de roupa. Trinta anos de máquina de costura.', '5581900000004');

-- coordenadas fictícias (tabela protegida)
insert into public.vendedor_local (vendedor_id, endereco, lat, lng) values
  ('11111111-1111-1111-1111-111111111111', 'Rua Fictícia A, 10', -8.0500 + 0.0044966, -34.9000),
  ('22222222-2222-2222-2222-222222222222', 'Rua Fictícia B, 20', -8.0500 + 0.0089932, -34.9000),
  ('33333333-3333-3333-3333-333333333333', 'Rua Fictícia C, 30', -8.0500 + 0.0134898, -34.9000),
  ('44444444-4444-4444-4444-444444444444', 'Rua Fictícia D, 40', -8.0500 + 0.0305769, -34.9000);

insert into public.produtos (vendedor_id, nome, preco, categoria, quantidade) values
  ('11111111-1111-1111-1111-111111111111', 'Marmita de frango com legumes', 18.00, 'Comida', 10),
  ('11111111-1111-1111-1111-111111111111', 'Marmita de carne de sol', 22.00, 'Comida', 8),
  ('22222222-2222-2222-2222-222222222222', 'Bolo de pote de chocolate', 8.00, 'Doces', 6),
  ('22222222-2222-2222-2222-222222222222', 'Bolo de pote de ninho', 8.00, 'Doces', 3),
  ('22222222-2222-2222-2222-222222222222', 'Brigadeiro (cento)', 90.00, 'Doces', 0),
  ('33333333-3333-3333-3333-333333333333', 'Alface (pé)', 3.00, 'Horta', 15),
  ('33333333-3333-3333-3333-333333333333', 'Coentro (molho)', 2.50, 'Horta', 20),
  ('44444444-4444-4444-4444-444444444444', 'Barra de calça', 15.00, 'Serviços', 10);
