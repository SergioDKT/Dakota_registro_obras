-- obras_por_provincia()
-- Devuelve el conteo de obras agrupado por provincia.
-- Incluye TODAS las provincias (LEFT JOIN), de modo que las que tienen 0 obras
-- también aparecen con total = 0. El emparejamiento con el mapa se hace por
-- código INE (2 dígitos), nunca por nombre.
create or replace function public.obras_por_provincia()
returns table (
  provincia_codigo text,
  provincia_nombre text,
  total bigint
)
language sql
stable
security invoker
set search_path = public
as $$
  select
    p.codigo  as provincia_codigo,
    p.nombre  as provincia_nombre,
    count(o.id) as total
  from public.provincias p
  left join public.obras o on o.provincia_codigo = p.codigo
  group by p.codigo, p.nombre
  order by p.codigo;
$$;

grant execute on function public.obras_por_provincia() to authenticated, anon;
