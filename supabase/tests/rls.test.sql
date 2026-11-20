-- RLS multi-restaurante y por rol. Todo ocurre en una transacción que se revierte.
begin;
set local search_path = public, extensions;

select plan(17);

-- Datos: dos restaurantes con una mesa, un plato y un pedido cada uno
insert into restaurants (id, slug, name) values
  ('00000000-0000-0000-0000-00000000000a', 'test-a', 'Test A'),
  ('00000000-0000-0000-0000-00000000000b', 'test-b', 'Test B');
insert into dining_tables (id, restaurant_id, number) values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-00000000000a', 1),
  ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-00000000000b', 1);
insert into menu_items (id, restaurant_id, name, price) values
  ('00000000-0000-0000-0000-0000000000a2', '00000000-0000-0000-0000-00000000000a', 'Plato A', 10),
  ('00000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-00000000000b', 'Plato B', 10);
insert into orders (restaurant_id, table_id, status) values
  ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000a1', 'pending'),
  ('00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-0000000000b1', 'pending');

insert into unanswered_questions (restaurant_id, question) values
  ('00000000-0000-0000-0000-00000000000a', '¿Aceptan mascotas?'),
  ('00000000-0000-0000-0000-00000000000b', '¿Hay estacionamiento?');

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a9', 'admin-a@test.local'),
  ('00000000-0000-0000-0000-0000000000a8', 'mozo-a@test.local'),
  ('00000000-0000-0000-0000-0000000000a7', 'cocina-a@test.local'),
  ('00000000-0000-0000-0000-0000000000b9', 'admin-b@test.local');
insert into profiles (id, restaurant_id, role, full_name) values
  ('00000000-0000-0000-0000-0000000000a9', '00000000-0000-0000-0000-00000000000a', 'admin', 'Admin A'),
  ('00000000-0000-0000-0000-0000000000a8', '00000000-0000-0000-0000-00000000000a', 'waiter', 'Mozo A'),
  ('00000000-0000-0000-0000-0000000000a7', '00000000-0000-0000-0000-00000000000a', 'kitchen', 'Cocina A'),
  ('00000000-0000-0000-0000-0000000000b9', '00000000-0000-0000-0000-00000000000b', 'admin', 'Admin B');

insert into floor_elements (restaurant_id, kind, width, height) values
  ('00000000-0000-0000-0000-00000000000a', 'bar', 200, 60),
  ('00000000-0000-0000-0000-00000000000b', 'bar', 200, 60);

-- Una sola sesión abierta por mesa
insert into table_sessions (restaurant_id, table_id)
values ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000a1');
select throws_ok(
  $$insert into table_sessions (restaurant_id, table_id)
    values ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000a1')$$,
  '23505', null, 'una mesa no admite dos sesiones abiertas'
);

-- Mozo del restaurante A
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000a8", "role": "authenticated"}';

select is((select count(*) from orders)::int, 1, 'mozo A solo ve los pedidos de A');
select is((select count(*) from menu_items where restaurant_id = '00000000-0000-0000-0000-00000000000b')::int, 0,
  'mozo A no ve la carta de B');
select is_empty(
  $$update menu_items set price = 99 where id = '00000000-0000-0000-0000-0000000000a2' returning id$$,
  'mozo A no puede editar la carta'
);
select lives_ok(
  $$update table_sessions set closed_at = now()
    where table_id = '00000000-0000-0000-0000-0000000000a1' and closed_at is null$$,
  'mozo A puede cerrar una sesión de mesa'
);
select is_empty(
  $$update orders set status = 'served' where restaurant_id = '00000000-0000-0000-0000-00000000000b' returning id$$,
  'mozo A no puede tocar pedidos de B'
);

select is((select count(*) from unanswered_questions)::int, 0, 'mozo A no ve preguntas sin respuesta');

select is((select count(*) from floor_elements)::int, 1, 'mozo A solo ve el plano de A');
select is_empty(
  $$update floor_elements set label = 'x' returning id$$,
  'mozo A no puede cambiar el plano'
);

-- Cocina del restaurante A
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000a7", "role": "authenticated"}';
select throws_ok(
  $$insert into table_sessions (restaurant_id, table_id)
    values ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000a1')$$,
  '42501', null, 'cocina no puede abrir mesas'
);

-- Admin del restaurante A
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000a9", "role": "authenticated"}';
select isnt_empty(
  $$update menu_items set price = 11 where id = '00000000-0000-0000-0000-0000000000a2' returning id$$,
  'admin A puede editar su carta'
);
select is_empty(
  $$update menu_items set price = 11 where id = '00000000-0000-0000-0000-0000000000b2' returning id$$,
  'admin A no puede editar la carta de B'
);
select throws_ok(
  $$insert into menu_items (restaurant_id, name, price) values ('00000000-0000-0000-0000-00000000000b', 'Intruso', 1)$$,
  '42501', null, 'admin A no puede crear platos en B'
);

select is((select count(*) from unanswered_questions)::int, 1, 'admin A solo ve las preguntas de A');
select throws_ok(
  $$insert into floor_elements (restaurant_id, kind, width, height) values ('00000000-0000-0000-0000-00000000000b', 'door', 60, 20)$$,
  '42501', null, 'admin A no puede editar el plano de B'
);

-- Anónimo: sin privilegios en la Data API
reset role;
set local role anon;
select throws_ok('select 1 from menu_items limit 1', '42501', null, 'anon no puede leer la carta');
select throws_ok('select 1 from orders limit 1', '42501', null, 'anon no puede leer pedidos');

select * from finish();
rollback;
