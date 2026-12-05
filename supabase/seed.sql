-- Datos ficticios de demo (restaurante peruano inventado). Idempotente: se puede ejecutar varias veces.

insert into public.restaurants (slug, name, city, opening_hours, currency, tax_rate, service_rate, latitude, longitude)
values (
  'demo', 'Sabores del Sur (demo)', 'Lima',
  '{"mon": [], "tue": [["12:00", "23:00"]], "wed": [["12:00", "23:00"]], "thu": [["12:00", "23:00"]],
    "fri": [["12:00", "23:00"]], "sat": [["12:00", "23:00"]], "sun": [["12:00", "23:00"]]}',
  'PEN', 0.18, 0, -12.1211, -77.0297
)
on conflict (slug) do update set
  opening_hours = excluded.opening_hours,
  currency = excluded.currency,
  tax_rate = excluded.tax_rate,
  service_rate = excluded.service_rate,
  latitude = excluded.latitude,
  longitude = excluded.longitude;

with r as (select id from public.restaurants where slug = 'demo')
insert into public.menu_categories (restaurant_id, name, sort_order)
select r.id, c.name, c.sort_order
from r, (values ('Entradas', 1), ('Platos de fondo', 2), ('Postres', 3), ('Bebidas', 4)) as c (name, sort_order)
on conflict (restaurant_id, name) do update set sort_order = excluded.sort_order;

with r as (select id from public.restaurants where slug = 'demo')
insert into public.dining_tables (restaurant_id, number, seats, pos_x, pos_y)
select r.id, n, 4, ((n - 1) % 3) * 120, ((n - 1) / 3) * 120
from r, generate_series(1, 6) as n
on conflict (restaurant_id, number) do nothing;

-- Alérgenos: solo el vocabulario cerrado de docs/04-agente.md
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
  ('Entradas', 'Anticuchos', 'Brochetas de corazón de res marinadas en ají panca y vinagre', array['corazón de res', 'ají panca', 'vinagre', 'papa'], array['sulfitos'], 28.00),
  ('Platos de fondo', 'Lomo saltado', 'Lomo fino salteado con cebolla, tomate y papas fritas', array['lomo de res', 'cebolla', 'tomate', 'papa', 'salsa de soya'], array['soya', 'gluten'], 42.00),
  ('Platos de fondo', 'Ají de gallina', 'Pollo deshilachado en crema de ají amarillo y nueces', array['pollo', 'ají amarillo', 'pan', 'nueces', 'leche'], array['lacteos', 'frutos_secos', 'gluten'], 36.00),
  ('Platos de fondo', 'Arroz con mariscos', 'Arroz al ají panca con mariscos del día', array['arroz', 'mariscos', 'ají panca'], array['moluscos', 'crustaceos'], 48.00),
  ('Platos de fondo', 'Tallarín saltado de verduras', 'Fideos salteados con verduras al wok', array['fideos', 'brócoli', 'zanahoria', 'salsa de soya'], array['soya', 'gluten'], 30.00),
  ('Postres', 'Suspiro limeño', 'Dulce de leche con merengue al oporto', array['leche', 'huevo', 'oporto'], array['lacteos', 'huevo', 'sulfitos'], 18.00),
  ('Bebidas', 'Chicha morada', 'Refresco de maíz morado, jarra personal', array['maíz morado', 'piña', 'canela'], array[]::text[], 12.00),
  ('Bebidas', 'Limonada frozen', 'Limón, hielo y hierbabuena', array['limón', 'hierbabuena'], array[]::text[], 14.00)
) as i (category, name, description, ingredients, allergens, price) on true
join cat on cat.name = i.category
on conflict (restaurant_id, name) do update set
  category_id = excluded.category_id,
  description = excluded.description,
  ingredients = excluded.ingredients,
  allergens = excluded.allergens,
  price = excluded.price;

with r as (select id from public.restaurants where slug = 'demo')
insert into public.knowledge_chunks (restaurant_id, source, content)
select r.id, d.source, d.content
from r, (values
  ('politicas', 'Horario: martes a domingo de 12:00 a 23:00. Lunes cerrado.'),
  ('politicas', 'Reservas: se aceptan hasta con 2 horas de anticipación, máximo 10 personas por mesa; se guarda la mesa 15 minutos.'),
  ('politicas', 'Terraza: disponible según el clima; en caso de lluvia se ofrece el salón interior.'),
  ('politicas', 'Alergias: el personal puede confirmar trazas en cocina; ante duda se recomienda consultar con el mozo.'),
  ('faq', 'Pagos: aceptamos efectivo, tarjetas Visa y Mastercard, y Yape o Plin. El pago se hace en caja o con el mozo.'),
  ('faq', 'Mascotas: se admiten mascotas pequeñas solo en la terraza.'),
  ('faq', 'Estacionamiento: no tenemos estacionamiento propio; hay uno público a media cuadra.'),
  ('faq', 'Delivery: no hacemos delivery; solo atención en el local y pedidos para llevar en caja.')
) as d (source, content)
where not exists (
  select 1 from public.knowledge_chunks k where k.restaurant_id = r.id and k.content = d.content
);

-- Minutos de cocina estimados por plato (el agente los usa hasta tener historial real)
update public.menu_items m
set prep_minutes = p.minutes
from public.restaurants r,
  (values ('Ceviche clásico', 12), ('Causa limeña', 8), ('Anticuchos', 15), ('Lomo saltado', 18),
          ('Ají de gallina', 12), ('Arroz con mariscos', 22), ('Tallarín saltado de verduras', 15),
          ('Suspiro limeño', 4), ('Chicha morada', 2), ('Limonada frozen', 4)
  ) as p (name, minutes)
where r.slug = 'demo' and m.restaurant_id = r.id and m.name = p.name and m.prep_minutes is null;

-- Plano del salón demo: salón (mesas cuadradas) y terraza (redondas). Unidades del lienzo 1000 × 700
update public.dining_tables t
set pos_x = p.x, pos_y = p.y, width = p.w, height = p.h, shape = p.shape
from public.restaurants r,
  (values (1, 90, 110, 100, 100, 'square'), (2, 290, 110, 100, 100, 'square'),
          (3, 90, 360, 100, 100, 'square'), (4, 290, 360, 100, 100, 'square'),
          (5, 680, 130, 120, 120, 'round'), (6, 680, 400, 120, 120, 'round')
  ) as p (number, x, y, w, h, shape)
where r.slug = 'demo' and t.restaurant_id = r.id and t.number = p.number;

-- Zonas del plano demo: las mesas redondas están en la terraza
update public.dining_tables t
set area = case when t.shape = 'round' then 'terrace' else 'indoor' end
from public.restaurants r
where r.slug = 'demo' and t.restaurant_id = r.id;

-- Una mesa de 6 en el salón y otra en la terraza: el caso 3 del enunciado reserva para 6
update public.dining_tables t
set seats = 6
from public.restaurants r
where r.slug = 'demo' and t.restaurant_id = r.id and t.number in (4, 6);
