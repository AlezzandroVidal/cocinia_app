-- Datos ficticios de demo (restaurante peruano inventado)

insert into public.restaurants (slug, name, city)
values ('demo', 'Sabores del Sur (demo)', 'Lima')
on conflict (slug) do nothing;

with r as (select id from public.restaurants where slug = 'demo')
insert into public.menu_categories (restaurant_id, name, sort_order)
select r.id, c.name, c.sort_order
from r, (values ('Entradas', 1), ('Platos de fondo', 2), ('Postres', 3), ('Bebidas', 4)) as c (name, sort_order);

with r as (select id from public.restaurants where slug = 'demo')
insert into public.dining_tables (restaurant_id, number, seats, pos_x, pos_y)
select r.id, n, 4, ((n - 1) % 3) * 120, ((n - 1) / 3) * 120
from r, generate_series(1, 6) as n
on conflict (restaurant_id, number) do nothing;

with r as (select id from public.restaurants where slug = 'demo'),
cat as (
  select c.id, c.name from public.menu_categories c join r on c.restaurant_id = r.id
)
insert into public.menu_items (restaurant_id, category_id, name, description, ingredients, allergens, price)
select r.id, cat.id, i.name, i.description, i.ingredients, i.allergens, i.price
from r
join (values
  ('Entradas', 'Ceviche clásico', 'Pescado fresco en leche de tigre con cebolla y ají', array['pescado', 'limón', 'cebolla', 'ají limo', 'camote'], array['pescado'], 38.00),
  ('Entradas', 'Causa limeña', 'Papa amarilla rellena de pollo y palta', array['papa amarilla', 'pollo', 'palta', 'mayonesa'], array['huevo'], 24.00),
  ('Entradas', 'Anticuchos', 'Brochetas de corazón de res con ají panca', array['corazón de res', 'ají panca', 'papa'], array[]::text[], 28.00),
  ('Platos de fondo', 'Lomo saltado', 'Lomo fino salteado con cebolla, tomate y papas fritas', array['lomo de res', 'cebolla', 'tomate', 'papa', 'salsa de soya'], array['soya', 'gluten'], 42.00),
  ('Platos de fondo', 'Ají de gallina', 'Pollo deshilachado en crema de ají amarillo y nueces', array['pollo', 'ají amarillo', 'pan', 'nueces', 'leche'], array['lacteos', 'frutos_secos', 'gluten'], 36.00),
  ('Platos de fondo', 'Arroz con mariscos', 'Arroz al ají panca con mariscos del día', array['arroz', 'mariscos', 'ají panca'], array['moluscos', 'crustaceos'], 48.00),
  ('Platos de fondo', 'Tallarín saltado de verduras', 'Fideos salteados con verduras al wok', array['fideos', 'brócoli', 'zanahoria', 'salsa de soya'], array['soya', 'gluten'], 30.00),
  ('Postres', 'Suspiro limeño', 'Dulce de leche con merengue al oporto', array['leche', 'huevo', 'oporto'], array['lacteos', 'huevo', 'sulfitos'], 18.00),
  ('Bebidas', 'Chicha morada', 'Refresco de maíz morado, jarra personal', array['maíz morado', 'piña', 'canela'], array[]::text[], 12.00),
  ('Bebidas', 'Limonada frozen', 'Limón, hielo y hierbabuena', array['limón', 'hierbabuena'], array[]::text[], 14.00)
) as i (category, name, description, ingredients, allergens, price) on true
join cat on cat.name = i.category;

with r as (select id from public.restaurants where slug = 'demo')
insert into public.knowledge_chunks (restaurant_id, source, content)
select r.id, 'politicas', d.content
from r, (values
  ('Horario: martes a domingo de 12:00 a 23:00. Lunes cerrado.'),
  ('Reservas: se aceptan hasta con 2 horas de anticipación, máximo 10 personas por mesa; se guarda la mesa 15 minutos.'),
  ('Terraza: disponible según el clima; en caso de lluvia se ofrece el salón interior.'),
  ('Alergias: el personal puede confirmar trazas en cocina; ante duda se recomienda consultar con el mozo.')
) as d (content);
