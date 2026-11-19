-- Reservas sin choques: la base de datos impide dos reservas activas solapadas en la misma mesa

create extension if not exists btree_gist with schema extensions;

alter table public.dining_tables
  add column area text not null default 'indoor' check (area in ('indoor', 'terrace'));

alter table public.reservations
  add column ends_at timestamptz,
  add column notes text;

update public.reservations set ends_at = starts_at + interval '2 hours' where ends_at is null;
alter table public.reservations alter column ends_at set not null;
alter table public.reservations add constraint reservations_valid_range check (ends_at > starts_at);

alter table public.reservations
  add constraint reservations_no_overlap exclude using gist (
    table_id with =,
    tstzrange(starts_at, ends_at) with &&
  ) where (status in ('pending', 'confirmed', 'seated') and table_id is not null);
