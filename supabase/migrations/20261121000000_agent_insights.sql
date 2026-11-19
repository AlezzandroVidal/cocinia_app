-- Fase 8: origen del pedido, valoración y errores del agente, preguntas sin respuesta

alter table public.orders
  add column source text not null default 'menu' check (source in ('menu', 'agent', 'staff'));

alter table public.messages
  add column rating smallint check (rating in (-1, 1)),
  add column error text;
create index on public.messages (created_at);

create table public.unanswered_questions (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  conversation_id uuid references public.conversations (id) on delete set null,
  question text not null check (char_length(question) between 1 and 500),
  status text not null default 'open' check (status in ('open', 'answered', 'dismissed')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);
create index on public.unanswered_questions (restaurant_id, status);

alter table public.unanswered_questions enable row level security;
create policy "admin all" on public.unanswered_questions for all
  using (restaurant_id = public.current_restaurant_id() and public.current_role_name() = 'admin')
  with check (restaurant_id = public.current_restaurant_id() and public.current_role_name() = 'admin');
