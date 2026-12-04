-- Feira Vizinha — Sprint 2: pedido (RF03), status (RF04) e aceite atômico do estoque (RF05).

-- RF03: cria o pedido com preços do banco (o navegador não decide o preço).
create function public.criar_pedido(p_vendedor uuid, p_itens jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_pedido uuid;
  v_item jsonb;
  v_prod public.produtos;
  v_qtd int;
begin
  if not exists (select 1 from public.perfis where id = auth.uid() and papel = 'cliente') then
    raise exception 'Entre como cliente para fazer pedidos';
  end if;
  if jsonb_typeof(p_itens) <> 'array' or jsonb_array_length(p_itens) = 0 then
    raise exception 'Escolha pelo menos um produto';
  end if;

  insert into public.pedidos (cliente_id, vendedor_id) values (auth.uid(), p_vendedor) returning id into v_pedido;

  for v_item in select * from jsonb_array_elements(p_itens) loop
    v_qtd := (v_item->>'quantidade')::int;
    select * into v_prod from public.produtos where id = (v_item->>'produto_id')::uuid and vendedor_id = p_vendedor;
    if not found then raise exception 'Produto não encontrado'; end if;
    if v_qtd is null or v_qtd < 1 then raise exception 'Quantidade inválida'; end if;
    if v_prod.quantidade < v_qtd then raise exception 'Produto esgotado: %', v_prod.nome; end if;
    insert into public.pedido_itens (pedido_id, produto_id, nome, preco, quantidade)
    values (v_pedido, v_prod.id, v_prod.nome, v_prod.preco, v_qtd);
  end loop;

  update public.pedidos set total = (select sum(preco * quantidade) from public.pedido_itens where pedido_id = v_pedido)
  where id = v_pedido;
  return v_pedido;
end $$;
grant execute on function public.criar_pedido to authenticated;

-- RF04 + RF05: muda o status. No "aceito", desconta o estoque na MESMA transação.
-- Concorrência: o UPDATE ... WHERE quantidade >= pedida trava a linha do produto; o segundo
-- aceite espera, reavalia o WHERE com o estoque já descontado, não acha linha e falha.
create function public.atualizar_status(p_pedido uuid, p_status text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_ped public.pedidos;
  v_item record;
begin
  select * into v_ped from public.pedidos where id = p_pedido for update; -- evita aceitar o mesmo pedido 2x
  if not found or v_ped.vendedor_id <> auth.uid() then raise exception 'Pedido não encontrado'; end if;

  if not ((v_ped.status = 'recebido' and p_status in ('aceito', 'recusado'))
       or (v_ped.status = 'aceito' and p_status = 'pronto')
       or (v_ped.status = 'pronto' and p_status = 'entregue')) then
    raise exception 'Não dá para passar de % para %', v_ped.status, p_status;
  end if;

  if p_status = 'aceito' then
    for v_item in select produto_id, quantidade from public.pedido_itens where pedido_id = p_pedido loop
      update public.produtos set quantidade = quantidade - v_item.quantidade
      where id = v_item.produto_id and quantidade >= v_item.quantidade;
      if not found then raise exception 'Produto esgotado'; end if; -- desfaz tudo (transação única)
    end loop;
  end if;

  update public.pedidos set status = p_status where id = p_pedido;
  return p_status;
end $$;
grant execute on function public.atualizar_status to authenticated;
