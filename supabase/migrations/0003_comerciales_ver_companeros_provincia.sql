-- Permite que un comercial vea el nombre de otros comerciales con los que
-- comparte al menos una provincia (ya ven sus obras en el listado compartido,
-- pero hasta ahora la RLS de `comerciales` ocultaba el nombre del autor si no
-- eras tú mismo o admin).
create or replace function public.comparte_provincia(target_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from comercial_provincias mia
    join comercial_provincias suya
      on suya.provincia_codigo = mia.provincia_codigo
    where mia.comercial_id = auth.uid()
      and suya.comercial_id = target_id
  );
$$;

create policy "comerciales: ver companeros de provincia"
  on public.comerciales
  for select
  to authenticated
  using (comparte_provincia(id));
