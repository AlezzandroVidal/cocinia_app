# Dataset del RAG · restaurante demo

Restaurante ficticio "Sabores del Sur (demo)", Lima. Datos propios, sin información de clientes reales.

## Fuentes

| `source` | Origen | Chunking | Cantidad |
|---|---|---|---|
| `menu` | `menu_items` + categoría (`make index-knowledge`) | Un chunk por plato: nombre, categoría, precio, descripción, ingredientes y alérgenos | 10 |
| `politicas` | `supabase/seed.sql` | Un chunk por política (horario, reservas, terraza, alergias) | 4 |
| `faq` | `supabase/seed.sql` | Un chunk por pregunta (pagos, mascotas, estacionamiento, delivery) | 4 |

Ejemplo de chunk de carta:

> Plato: Lomo saltado (Platos de fondo). Precio: S/ 42.00. Descripción: Lomo fino salteado con cebolla, tomate y papas fritas. Ingredientes: lomo de res, cebolla, tomate, papa, salsa de soya. Alérgenos: soya, gluten.

## Embeddings y búsqueda

- Modelo `gemini-embedding-001`, 768 dimensiones, índice HNSW coseno.
- Columna `search` (`tsvector` en español) con índice GIN.
- `match_knowledge_hybrid` fusiona ambas listas con RRF (k = 60) y el backend descarta lo que no supera `RAG_MIN_SIMILARITY` sin coincidencia de texto.

## Vocabulario de alérgenos

Cerrado y compartido por la BD, la API (validación), el frontend (filtros) y el agente: `gluten`, `crustaceos`, `huevo`, `pescado`, `mani`, `soya`, `lacteos`, `frutos_secos`, `apio`, `mostaza`, `sesamo`, `sulfitos`, `moluscos`, `altramuces`.

## Exportar

```sql
select source, content, metadata from knowledge_chunks
where restaurant_id = (select id from restaurants where slug = 'demo') order by source;
```
