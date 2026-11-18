-- Prototipo: rol Area Manager, su equipo de comerciales y ajuste de avisos por correo.
-- Todo aditivo: con las columnas nuevas vacías, la app real se comporta igual que antes.

alter table public.comerciales drop constraint comerciales_rol_check;
alter table public.comerciales add constraint comerciales_rol_check
  check (rol in ('comercial', 'admin', 'area_manager'));

-- Un comercial tiene como mucho un Area Manager
alter table public.comerciales
  add column area_manager_id uuid references public.comerciales(id) on delete set null;

-- Avisos de obra nueva por correo. null = lo de siempre (admin: todas, o las de sus provincias si tiene; resto: ninguna)
alter table public.comerciales
  add column notificaciones text check (notificaciones in ('ninguna', 'todas', 'area'));

-- ¿Es p_comercial del equipo del usuario actual, y este es un Area Manager activo?
-- security definer: se usa dentro de políticas de comerciales/obras sin recursión de RLS.
create or replace function public.es_de_mi_equipo(p_comercial uuid)
returns boolean
language sql
stable
security definer
set search_path to 'public'
as $$
  select exists (
    select 1
    from comerciales c
    join comerciales am on am.id = c.area_manager_id
    where c.id = p_comercial
      and am.id = auth.uid()
      and am.rol = 'area_manager'
      and am.activo
  )
$$;

create policy "comerciales: ver mi equipo" on public.comerciales
  for select using (es_de_mi_equipo(id));

create policy "obras: ver las de mi equipo" on public.obras
  for select using (es_de_mi_equipo(comercial_id));
