-- Landing pública: visitantes anónimos que conversan con el bot y reservan sin cuenta

alter table public.conversations drop constraint conversations_actor_check;
alter table public.conversations
  add constraint conversations_actor_check
  check (actor in ('customer', 'waiter', 'kitchen', 'admin', 'visitor')),
  -- Identidad firmada que guarda el navegador del visitante: solo él retoma su chat
  add column visitor_id uuid;
create index on public.conversations (visitor_id) where visitor_id is not null;

-- Teléfono de contacto: el visitante no tiene cuenta y el local puede necesitar llamarle
alter table public.reservations
  add column phone text check (phone ~ '^\+?[0-9 ]{6,20}$');
