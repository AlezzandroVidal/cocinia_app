-- Escanear el QR de una mesa ocupada genera un aviso para el personal
alter table public.waiter_calls drop constraint waiter_calls_kind_check;
alter table public.waiter_calls
  add constraint waiter_calls_kind_check check (kind in ('waiter', 'bill', 'scan'));
