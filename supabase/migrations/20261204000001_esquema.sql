-- Feira Vizinha — esquema, RLS e funções (Sprint 1).
-- Regra de ouro (RNF01): lat/lng e endereço do vendedor ficam só em vendedor_local,
-- que ninguém além do dono consegue ler. A distância é calculada aqui no banco.

create extension if not exists pgcrypto with schema extensions;

-- ---------- tabelas ----------
create table public.perfis (
  id uuid primary key references auth.users on delete cascade,
  papel text not null check (papel in ('cliente', 'vendedor')),
  nome text not null,
  criado_em timestamptz not null default now()
);

create table public.bairros (
  nome text primary key,
  lat double precision not null,  -- centro do bairro (dado público, não é endereço de ninguém)
  lng double precision not null
);

create table public.vendedores (
  id uuid primary key references public.perfis on delete cascade,
  nome_loja text not null check (length(trim(nome_loja)) between 2 and 60),
  bairro text not null references public.bairros,
  categoria text not null check (categoria in ('Comida', 'Doces', 'Horta', 'Artesanato', 'Serviços')),
  historia text not null default '' check (length(historia) <= 600),
  whatsapp text not null check (whatsapp ~ '^[0-9]{10,13}$'),
  foto_url text,
  criado_em timestamptz not null default now()
);

-- Protegida: só o próprio vendedor lê e escreve.
create table public.vendedor_local (
  vendedor_id uuid primary key references public.vendedores on delete cascade,
  endereco text not null default '',
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180)
);

create table public.produtos (
  id uuid primary key default gen_random_uuid(),
  vendedor_id uuid not null references public.vendedores on delete cascade,
  nome text not null check (length(trim(nome)) between 2 and 80),
  preco numeric(10, 2) not null check (preco >= 0),
  categoria text not null check (categoria in ('Comida', 'Doces', 'Horta', 'Artesanato', 'Serviços')),
  quantidade int not null default 0 check (quantidade >= 0), -- estoque nunca negativo, nem por bug
  foto_url text,
  criado_em timestamptz not null default now()
);
create index on public.produtos (vendedor_id);

create table public.pedidos (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references public.perfis on delete cascade,
  vendedor_id uuid not null references public.vendedores on delete cascade,
  status text not null default 'recebido' check (status in ('recebido', 'aceito', 'pronto', 'entregue', 'recusado')),
  total numeric(10, 2) not null default 0,
  criado_em timestamptz not null default now()
);
create index on public.pedidos (cliente_id);
create index on public.pedidos (vendedor_id);

create table public.pedido_itens (
  id bigint generated always as identity primary key,
  pedido_id uuid not null references public.pedidos on delete cascade,
  produto_id uuid not null references public.produtos on delete cascade,
  nome text not null,
  preco numeric(10, 2) not null,
  quantidade int not null check (quantidade > 0)
);
create index on public.pedido_itens (pedido_id);

-- Linha do tempo do status (tela "Meus pedidos")
create table public.pedido_historico (
  id bigint generated always as identity primary key,
  pedido_id uuid not null references public.pedidos on delete cascade,
  status text not null,
  em timestamptz not null default now()
);
create index on public.pedido_historico (pedido_id);

-- ---------- gatilhos ----------
-- Cria o perfil a partir do cadastro (nome e papel vêm em options.data do signUp).
create function public.criar_perfil() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.perfis (id, papel, nome)
  values (new.id,
          case when new.raw_user_meta_data->>'papel' = 'vendedor' then 'vendedor' else 'cliente' end,
          coalesce(nullif(trim(new.raw_user_meta_data->>'nome'), ''), 'Vizinho'));
  return new;
end $$;
create trigger ao_criar_usuario after insert on auth.users
  for each row execute function public.criar_perfil();

create function public.registrar_status() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.pedido_historico (pedido_id, status) values (new.id, new.status);
  return new;
end $$;
create trigger ao_mudar_status after insert or update of status on public.pedidos
  for each row execute function public.registrar_status();

-- ---------- RLS ----------
alter table public.perfis enable row level security;
alter table public.bairros enable row level security;
alter table public.vendedores enable row level security;
alter table public.vendedor_local enable row level security;
alter table public.produtos enable row level security;
alter table public.pedidos enable row level security;
alter table public.pedido_itens enable row level security;
alter table public.pedido_historico enable row level security;

create policy "vê o próprio perfil" on public.perfis for select using (id = auth.uid());
create policy "vendedor vê nome de quem pediu" on public.perfis for select
  using (exists (select 1 from public.pedidos p where p.cliente_id = perfis.id and p.vendedor_id = auth.uid()));
create policy "edita o próprio perfil" on public.perfis for update using (id = auth.uid()) with check (id = auth.uid());

create policy "bairros são públicos" on public.bairros for select using (true);

create policy "vitrine é pública" on public.vendedores for select using (true);
create policy "vendedor cria a própria loja" on public.vendedores for insert
  with check (id = auth.uid() and exists (select 1 from public.perfis where id = auth.uid() and papel = 'vendedor'));
create policy "vendedor edita a própria loja" on public.vendedores for update using (id = auth.uid()) with check (id = auth.uid());

-- vendedor_local: nenhuma política de leitura para terceiros. Nem anon nem outros usuários enxergam.
create policy "só o dono" on public.vendedor_local for all using (vendedor_id = auth.uid()) with check (vendedor_id = auth.uid());

create policy "produtos são públicos" on public.produtos for select using (true);
create policy "vendedor gerencia os próprios produtos" on public.produtos for all
  using (vendedor_id = auth.uid()) with check (vendedor_id = auth.uid());

-- Pedidos: leitura pelas duas pontas; escrita só pelas funções abaixo (sem política de insert/update).
create policy "pontas do pedido" on public.pedidos for select using (auth.uid() in (cliente_id, vendedor_id));
create policy "itens das pontas" on public.pedido_itens for select
  using (exists (select 1 from public.pedidos p where p.id = pedido_id and auth.uid() in (p.cliente_id, p.vendedor_id)));
create policy "histórico das pontas" on public.pedido_historico for select
  using (exists (select 1 from public.pedidos p where p.id = pedido_id and auth.uid() in (p.cliente_id, p.vendedor_id)));

-- Produtos não podem ter o estoque mexido por cliente; o vendedor edita pelo formulário.
-- O cliente só desconta estoque indiretamente, quando o vendedor aceita (aceitar via atualizar_status).

-- ---------- funções ----------
-- Haversine em km (raio médio da Terra 6371 km).
create function public.distancia_km(lat1 double precision, lng1 double precision, lat2 double precision, lng2 double precision)
returns double precision language sql immutable as $$
  select 2 * 6371 * asin(sqrt(
    power(sin(radians(lat2 - lat1) / 2), 2) +
    cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lng2 - lng1) / 2), 2)))
$$;

-- RF02 + RNF01: devolve só bairro e distância arredondada a 0,5 km. Nunca lat/lng/endereço.
create function public.buscar_vendedores(
  p_lat double precision, p_lng double precision, p_raio_km double precision,
  p_categoria text default null, p_termo text default null)
returns table (id uuid, nome_loja text, bairro text, categoria text, foto_url text, distancia text, ordem int)
language sql stable security definer set search_path = '' as $$
  with base as (
    select v.id, v.nome_loja, v.bairro, v.categoria, v.foto_url,
           public.distancia_km(p_lat, p_lng, l.lat, l.lng) as km
    from public.vendedores v
    join public.vendedor_local l on l.vendedor_id = v.id
    where (p_categoria is null or v.categoria = p_categoria)
      and (p_termo is null or trim(p_termo) = ''
           or v.nome_loja ilike '%' || p_termo || '%'
           or v.categoria ilike '%' || p_termo || '%'
           or exists (select 1 from public.produtos pr where pr.vendedor_id = v.id and pr.nome ilike '%' || p_termo || '%'))
  )
  select id, nome_loja, bairro, categoria, foto_url,
         '~' || replace(trim(trailing '.' from trim(trailing '0' from
           to_char(greatest(0.5, round(km * 2) / 2), 'FM9990.0'))), '.', ',') || ' km',
         (row_number() over (order by km))::int
  from base
  where km <= least(p_raio_km, 5)
  order by km
$$;
grant execute on function public.buscar_vendedores to anon, authenticated;

-- Quem não é dono não pode chamar as funções internas como API
revoke execute on function public.criar_perfil, public.registrar_status from anon, authenticated, public;

-- ---------- fotos ----------
insert into storage.buckets (id, name, public) values ('fotos', 'fotos', true) on conflict do nothing;
create policy "fotos públicas" on storage.objects for select using (bucket_id = 'fotos');
create policy "envia na própria pasta" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "troca na própria pasta" on storage.objects for update to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text);

-- Realtime para o status aparecer sem recarregar
alter publication supabase_realtime add table public.pedidos;
