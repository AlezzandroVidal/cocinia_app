-- Chat estilo ChatGPT: historial con título, ocultar conversaciones, adjuntos y edición.
-- Ocultar y reemplazar no borran: el admin conserva la auditoría en «Rendimiento del bot».
alter table public.conversations
  add column title text check (char_length(title) <= 80),
  add column hidden_at timestamptz;

alter table public.messages
  add column attachments jsonb not null default '[]'::jsonb,
  add column superseded_at timestamptz;

create index on public.conversations (user_id) where hidden_at is null;
