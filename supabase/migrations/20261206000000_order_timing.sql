-- Tiempos de cocina: estimado por plato y hora real de cada cambio de estado
alter table public.menu_items
  add column prep_minutes smallint check (prep_minutes between 1 and 180);

alter table public.orders
  add column preparing_at timestamptz,
  add column ready_at timestamptz,
  add column served_at timestamptz,
  -- Marca de los datos de demo; antes iba en notes y ahora notes la ve el personal
  add column demo_tag text;

update public.orders
set demo_tag = notes, notes = null
where notes in ('historial-demo', 'servicio-demo');

-- Guarda la primera vez que el pedido llega a cada estado; un valor ya puesto no se pisa
create function public.stamp_order_status() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.status = 'preparing' then new.preparing_at := coalesce(new.preparing_at, now());
  elsif new.status = 'ready' then new.ready_at := coalesce(new.ready_at, now());
  elsif new.status = 'served' then new.served_at := coalesce(new.served_at, now());
  end if;
  return new;
end;
$$;

create trigger orders_stamp_status
before insert or update of status on public.orders
for each row execute function public.stamp_order_status();

create index on public.orders (restaurant_id, ready_at) where ready_at is not null;
