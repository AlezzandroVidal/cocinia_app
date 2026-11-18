-- Un solo borrador por sesión de mesa: evita carritos duplicados con toques simultáneos
create unique index orders_one_draft_per_session
  on public.orders (session_id) where status = 'draft';
