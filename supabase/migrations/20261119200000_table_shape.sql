-- Forma de la mesa para el plano del salón
alter table public.dining_tables
  add column shape text not null default 'square' check (shape in ('square', 'round'));
