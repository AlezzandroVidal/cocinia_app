-- Primer comensal que escanea una mesa abierta por el personal: entra sin aviso de "mesa ocupada".
-- Los escaneos siguientes sí avisan, porque ya hay alguien sentado.
alter table public.table_sessions add column guest_joined_at timestamptz;
