-- RAG híbrido: búsqueda por texto en español + vectorial, combinadas con Reciprocal Rank Fusion
-- Solo se agregaron comentarios después de aplicarla: Supabase la identifica por su versión.

-- Índice de texto completo en español, calculado solo al guardar
alter table public.knowledge_chunks
  add column search tsvector generated always as (to_tsvector('spanish', content)) stored;
create index knowledge_chunks_search_idx on public.knowledge_chunks using gin (search);

create function public.match_knowledge_hybrid(
  p_restaurant uuid,
  p_query text,
  p_embedding extensions.vector(768) default null,
  p_k int default 5
)
returns table (id uuid, source text, content text, similarity float, lexical boolean, score float)
language sql stable set search_path = public, extensions as $$
  -- vec: los 20 fragmentos con el vector más cercano a la pregunta (pgvector, coseno)
  with vec as (
    select c.id,
           1 - (c.embedding <=> p_embedding) as similarity,
           row_number() over (order by c.embedding <=> p_embedding) as position
    from knowledge_chunks c
    where c.restaurant_id = p_restaurant and c.embedding is not null and p_embedding is not null
    order by c.embedding <=> p_embedding
    limit 20
  ),
  -- txt: los 20 fragmentos que contienen las palabras de la pregunta (full text)
  txt as (
    select c.id, row_number() over (order by ts_rank_cd(c.search, q) desc) as position
    from knowledge_chunks c, websearch_to_tsquery('spanish', p_query) q
    where c.restaurant_id = p_restaurant and c.search @@ q
    limit 20
  )
  -- Fusión RRF: suma 1/(60 + puesto) de cada lista; premia aparecer arriba en ambas
  select c.id, c.source, c.content,
         coalesce(vec.similarity, 0) as similarity,
         txt.id is not null as lexical,
         coalesce(1.0 / (60 + vec.position), 0) + coalesce(1.0 / (60 + txt.position), 0) as score
  from knowledge_chunks c
  left join vec on vec.id = c.id
  left join txt on txt.id = c.id
  where vec.id is not null or txt.id is not null
  order by score desc
  limit p_k
$$;

-- Solo el backend (service key) puede llamarla
revoke execute on function public.match_knowledge_hybrid from public, anon, authenticated;
grant execute on function public.match_knowledge_hybrid to service_role;
