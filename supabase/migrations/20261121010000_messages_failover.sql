-- Respuesta servida por un proveedor de respaldo (el principal falló)
alter table public.messages add column failover boolean not null default false;
