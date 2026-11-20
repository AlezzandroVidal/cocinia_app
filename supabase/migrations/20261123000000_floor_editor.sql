-- Editor completo del salón: pisos, mesas giradas y elementos fijos (barra, paredes, puertas…)

create table public.floors (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  level smallint not null default 0,
  created_at timestamptz not null default now()
);
create index on public.floors (restaurant_id, level);

alter table public.dining_tables
  add column rotation smallint not null default 0 check (rotation between 0 and 359),
  -- Sin piso cuenta como el primero: las mesas creadas desde «Mesas y QR» no eligen piso
  add column floor_id uuid references public.floors (id) on delete set null;

create table public.floor_elements (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  floor_id uuid references public.floors (id) on delete cascade,
  kind text not null check (kind in ('wall', 'bar', 'door', 'window', 'plant', 'kitchen', 'cashier', 'restroom', 'stairs', 'zone')),
  label text,
  pos_x real not null default 0,
  pos_y real not null default 0,
  width real not null check (width > 0),
  height real not null check (height > 0),
  rotation smallint not null default 0 check (rotation between 0 and 359),
  created_at timestamptz not null default now()
);
create index on public.floor_elements (restaurant_id);

-- Cada restaurante existente arranca con un piso que contiene sus mesas
insert into public.floors (restaurant_id, name, level)
select id, 'Primer piso', 0 from public.restaurants;
update public.dining_tables t set floor_id = f.id
from public.floors f where f.restaurant_id = t.restaurant_id;

alter table public.floors enable row level security;
alter table public.floor_elements enable row level security;

-- Igual que las mesas: lo ve todo el personal y solo el admin lo cambia
do $$
declare t text;
begin
  foreach t in array array['floors', 'floor_elements'] loop
    execute format('create policy "staff read" on public.%I for select
      using (restaurant_id = public.current_restaurant_id())', t);
    execute format('create policy "admin write" on public.%I for all
      using (restaurant_id = public.current_restaurant_id() and public.current_role_name() = ''admin'')
      with check (restaurant_id = public.current_restaurant_id() and public.current_role_name() = ''admin'')', t);
  end loop;
end $$;
