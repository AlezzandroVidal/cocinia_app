-- Operación del restaurante: configuración, sesiones de mesa y métricas del agente

alter table public.restaurants
  add column opening_hours jsonb not null default '{}',
  add column currency text not null default 'PEN',
  add column tax_rate numeric(5, 4) not null default 0.18 check (tax_rate between 0 and 1),
  add column service_rate numeric(5, 4) not null default 0 check (service_rate between 0 and 1),
  add column latitude double precision check (latitude between -90 and 90),
  add column longitude double precision check (longitude between -180 and 180);

-- Una sesión por grupo de comensales: aísla pedidos y chats de clientes anteriores
create table public.table_sessions (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  table_id uuid not null references public.dining_tables (id) on delete cascade,
  opened_by uuid references auth.users (id) on delete set null,
  opened_at timestamptz not null default now(),
  closed_at timestamptz,
  check (closed_at is null or closed_at >= opened_at)
);
create index on public.table_sessions (restaurant_id);
create unique index table_sessions_one_open_per_table
  on public.table_sessions (table_id) where closed_at is null;

alter table public.orders
  add column session_id uuid references public.table_sessions (id) on delete set null;
alter table public.waiter_calls
  add column session_id uuid references public.table_sessions (id) on delete set null;
alter table public.conversations
  add column session_id uuid references public.table_sessions (id) on delete set null;
create index on public.orders (session_id);
create index on public.waiter_calls (session_id);
create index on public.conversations (session_id);

alter table public.messages
  add column provider text,
  add column model text,
  add column latency_ms int check (latency_ms >= 0),
  add column tokens_in int check (tokens_in >= 0),
  add column tokens_out int check (tokens_out >= 0),
  add column tool_name text,
  add column prompt_version text;

alter table public.menu_categories add constraint menu_categories_name_key unique (restaurant_id, name);
alter table public.menu_items add constraint menu_items_name_key unique (restaurant_id, name);

alter table public.table_sessions enable row level security;

create policy "staff read" on public.table_sessions for select
  using (restaurant_id = public.current_restaurant_id());
create policy "front write" on public.table_sessions for all
  using (restaurant_id = public.current_restaurant_id() and public.current_role_name() in ('admin', 'waiter'))
  with check (restaurant_id = public.current_restaurant_id() and public.current_role_name() in ('admin', 'waiter'));

alter publication supabase_realtime add table public.table_sessions;
