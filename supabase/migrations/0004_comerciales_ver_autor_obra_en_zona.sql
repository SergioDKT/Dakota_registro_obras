-- Si alguien (típicamente un admin, que no tiene provincias asignadas propias)
-- registra una obra en una provincia que cubre un comercial, ese comercial debe
-- poder ver su nombre — la obra ya es visible en su zona (ver policy
-- "obras: ver provincias propias o admin"), solo faltaba el nombre del autor.
create or replace function public.autor_en_mi_zona(target_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from obras o
    join comercial_provincias cp on cp.provincia_codigo = o.provincia_codigo
    where o.comercial_id = target_id
      and cp.comercial_id = auth.uid()
  );
$$;

create policy "comerciales: ver autor de obra en mi zona"
  on public.comerciales
  for select
  to authenticated
  using (autor_en_mi_zona(id));
