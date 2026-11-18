-- Cocinia: esquema inicial con RLS multi-restaurante y búsqueda vectorial

create extension if not exists vector with schema extensions;

create type public.app_role as enum ('admin', 'waiter', 'kitchen');
create type public.order_status as enum ('draft', 'pending', 'preparing', 'ready', 'served', 'cancelled');

-- Tablas -----------------------------------------------------------------

create table public.restaurants (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  city text,
  timezone text not null default 'America/Lima',
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  role public.app_role not null,
  full_name text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create index on public.profiles (restaurant_id);

create table public.dining_tables (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  number int not null,
  seats int not null default 4 check (seats > 0),
  qr_token uuid not null unique default gen_random_uuid(),
  pos_x real not null default 0,
  pos_y real not null default 0,
  width real not null default 80,
  height real not null default 80,
  is_active boolean not null default true,
  unique (restaurant_id, number)
);

create table public.menu_categories (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  name text not null,
  sort_order int not null default 0
);
create index on public.menu_categories (restaurant_id);

create table public.menu_items (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  category_id uuid references public.menu_categories (id) on delete set null,
  name text not null,
  description text not null default '',
  ingredients text[] not null default '{}',
  allergens text[] not null default '{}',
  price numeric(10, 2) not null check (price >= 0),
  image_url text,
  is_available boolean not null default true,
  created_at timestamptz not null default now()
);
create index on public.menu_items (restaurant_id);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  table_id uuid not null references public.dining_tables (id) on delete cascade,
  status public.order_status not null default 'draft',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.orders (restaurant_id, status);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  menu_item_id uuid not null references public.menu_items (id),
  quantity int not null check (quantity > 0),
  unit_price numeric(10, 2) not null,
  notes text
);
create index on public.order_items (order_id);

create table public.waiter_calls (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  table_id uuid not null references public.dining_tables (id) on delete cascade,
  kind text not null default 'waiter' check (kind in ('waiter', 'bill')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);
create index on public.waiter_calls (restaurant_id) where resolved_at is null;

create table public.reservations (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  table_id uuid references public.dining_tables (id) on delete set null,
  guest_name text not null,
  email text,
  party_size int not null check (party_size > 0),
  starts_at timestamptz not null,
  area text not null default 'indoor' check (area in ('indoor', 'terrace')),
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'cancelled', 'seated')),
  created_at timestamptz not null default now()
);
create index on public.reservations (restaurant_id, starts_at);

create table public.knowledge_chunks (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  source text not null,
  content text not null,
  metadata jsonb not null default '{}',
  embedding extensions.vector(768),
  created_at timestamptz not null default now()
);
create index on public.knowledge_chunks (restaurant_id);
create index on public.knowledge_chunks using hnsw (embedding extensions.vector_cosine_ops);

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  actor text not null check (actor in ('customer', 'waiter', 'kitchen', 'admin')),
  table_id uuid references public.dining_tables (id) on delete set null,
  user_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.messages (
  id bigint generated always as identity primary key,
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  role text not null check (role in ('user', 'assistant', 'tool')),
  content text not null,
  created_at timestamptz not null default now()
);
create index on public.messages (conversation_id);

-- Utilidades -------------------------------------------------------------

create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end $$;

create trigger orders_touch before update on public.orders
for each row execute function public.touch_updated_at();

create function public.current_restaurant_id() returns uuid
language sql stable security definer set search_path = public as $$
  select restaurant_id from public.profiles where id = auth.uid() and is_active
$$;

create function public.current_role_name() returns public.app_role
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid() and is_active
$$;

create function public.match_knowledge(p_restaurant uuid, p_embedding extensions.vector(768), p_k int default 5)
returns table (id uuid, source text, content text, metadata jsonb, similarity float)
language sql stable set search_path = public, extensions as $$
  select c.id, c.source, c.content, c.metadata, 1 - (c.embedding <=> p_embedding) as similarity
  from public.knowledge_chunks c
  where c.restaurant_id = p_restaurant
  order by c.embedding <=> p_embedding
  limit p_k
$$;

revoke execute on function public.match_knowledge from public, anon, authenticated;

-- RLS --------------------------------------------------------------------

alter table public.restaurants enable row level security;
alter table public.profiles enable row level security;
alter table public.dining_tables enable row level security;
alter table public.menu_categories enable row level security;
alter table public.menu_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.waiter_calls enable row level security;
alter table public.reservations enable row level security;
alter table public.knowledge_chunks enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;

create policy "staff read" on public.restaurants for select
  using (id = public.current_restaurant_id());
create policy "admin update" on public.restaurants for update
  using (id = public.current_restaurant_id() and public.current_role_name() = 'admin');

-- Lectura para el personal, escritura solo admin
do $$
declare t text;
begin
  foreach t in array array['profiles', 'dining_tables', 'menu_categories', 'menu_items'] loop
    execute format('create policy "staff read" on public.%I for select
      using (restaurant_id = public.current_restaurant_id())', t);
    execute format('create policy "admin write" on public.%I for all
      using (restaurant_id = public.current_restaurant_id() and public.current_role_name() = ''admin'')
      with check (restaurant_id = public.current_restaurant_id() and public.current_role_name() = ''admin'')', t);
  end loop;
end $$;

-- Operación diaria: lectura para todo el personal, escritura mozo y admin
do $$
declare t text;
begin
  foreach t in array array['order_items', 'waiter_calls', 'reservations'] loop
    execute format('create policy "staff read" on public.%I for select
      using (restaurant_id = public.current_restaurant_id())', t);
    execute format('create policy "front write" on public.%I for all
      using (restaurant_id = public.current_restaurant_id() and public.current_role_name() in (''admin'', ''waiter''))
      with check (restaurant_id = public.current_restaurant_id() and public.current_role_name() in (''admin'', ''waiter''))', t);
  end loop;
end $$;

create policy "staff read" on public.orders for select
  using (restaurant_id = public.current_restaurant_id());
create policy "staff update status" on public.orders for update
  using (restaurant_id = public.current_restaurant_id());
create policy "front insert" on public.orders for insert
  with check (restaurant_id = public.current_restaurant_id() and public.current_role_name() in ('admin', 'waiter'));

create policy "admin read" on public.knowledge_chunks for select
  using (restaurant_id = public.current_restaurant_id() and public.current_role_name() = 'admin');
create policy "admin read" on public.conversations for select
  using (restaurant_id = public.current_restaurant_id() and public.current_role_name() = 'admin');
create policy "admin read" on public.messages for select
  using (exists (
    select 1 from public.conversations c
    where c.id = conversation_id
      and c.restaurant_id = public.current_restaurant_id()
      and public.current_role_name() = 'admin'
  ));

-- Realtime para cocina y llamados
alter publication supabase_realtime add table public.orders, public.order_items, public.waiter_calls;
