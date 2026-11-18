-- Supabase ya no concede acceso a la Data API sobre public por defecto.
-- anon queda sin privilegios: los clientes por QR pasan por el backend (ADR 0002).

grant select, insert, update, delete on all tables in schema public to service_role, authenticated;
grant usage, select on all sequences in schema public to service_role, authenticated;
grant execute on function public.match_knowledge to service_role;

alter default privileges in schema public
  grant select, insert, update, delete on tables to service_role, authenticated;
alter default privileges in schema public
  grant usage, select on sequences to service_role, authenticated;
