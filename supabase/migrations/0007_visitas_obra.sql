-- Visitas múltiples por obra (1 obra → N visitas). La obra sigue siendo la ficha
-- maestra; cada visita es un apunte de bitácora. `obras.fecha_visita` pasa a ser
-- "fecha de la última visita", mantenida por trigger (no se escribe ya a mano).

create table if not exists public.visitas (
  id           uuid primary key default gen_random_uuid(),
  obra_id      uuid not null references public.obras(id) on delete cascade,
  comercial_id uuid not null references public.comerciales(id) default auth.uid(),
  fecha        date not null,
  con_quien    text,          -- con quién se reunió (opcional)
  resultado    text,          -- qué se vio/habló/resultado de la visita (opcional)
  creado_en    timestamptz not null default now()
);

-- Índice compuesto: sirve al listado por obra y al max(fecha) del trigger.
create index if not exists visitas_obra_fecha_idx on public.visitas (obra_id, fecha);

alter table public.visitas enable row level security;

-- SELECT delegada a obras: una visita es visible exactamente cuando su obra lo es
-- (la subconsulta se evalúa bajo la RLS de obras del usuario actual).
create policy "visitas: ver si veo la obra"
  on public.visitas for select to authenticated
  using (exists (select 1 from public.obras o where o.id = obra_id));

-- INSERT/DELETE: solo el autor de la obra o un admin, y la visita la firma quien la registra.
create policy "visitas: insertar en obra propia o admin"
  on public.visitas for insert to authenticated
  with check (
    comercial_id = auth.uid()
    and exists (
      select 1 from public.obras o
      where o.id = obra_id and (o.comercial_id = auth.uid() or public.es_admin())
    )
  );

create policy "visitas: borrar en obra propia o admin"
  on public.visitas for delete to authenticated
  using (
    exists (
      select 1 from public.obras o
      where o.id = obra_id and (o.comercial_id = auth.uid() or public.es_admin())
    )
  );

-- Mantiene obras.fecha_visita = max(fecha) de sus visitas (NULL si no queda ninguna).
-- SECURITY DEFINER para poder actualizar obras sin chocar con su RLS de UPDATE.
create or replace function public.sync_fecha_visita()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_obra_id uuid := coalesce(NEW.obra_id, OLD.obra_id);
begin
  update obras
  set fecha_visita = (select max(fecha) from visitas where obra_id = v_obra_id)
  where id = v_obra_id;
  return null; -- AFTER trigger
end;
$$;

create trigger trg_sync_fecha_visita
  after insert or update or delete on public.visitas
  for each row execute function public.sync_fecha_visita();

-- Backfill idempotente (re-ejecutable): cada obra con fecha_visita que no tenga ya una
-- visita con esa misma fecha genera su visita histórica, firmada por el autor de la obra.
-- Se desactiva trg_obras_proteger para que el histórico no marque las obras como
-- "recién actualizadas" (actualizado_en).
alter table public.obras disable trigger trg_obras_proteger;

insert into public.visitas (obra_id, comercial_id, fecha)
select o.id, o.comercial_id, o.fecha_visita
from public.obras o
where o.fecha_visita is not null
  and not exists (
    select 1 from public.visitas v
    where v.obra_id = o.id and v.fecha = o.fecha_visita
  );

alter table public.obras enable trigger trg_obras_proteger;
