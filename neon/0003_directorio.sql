-- Prototipo Palermo en Neon: directorio de empresas (promotoras y constructoras) y contactos (jefes de obra…).
-- Las obras enlazan promotora_id, constructora_id y jefe_id. Los campos de texto de siempre (promotora,
-- constructora, jefe_obra, contacto) se siguen rellenando con el nombre y el teléfono del elegido, así que
-- exportar, filtros, analíticas y la vista previa funcionan igual.

create extension if not exists unaccent;
create extension if not exists fuzzystrmatch;

-- Clave para comparar nombres: sin mayúsculas, acentos, espacios ni signos ('Clásica  urbana' = 'clasicaurbana')
create or replace function public.clave_nombre(t text) returns text language sql immutable as $$
  select regexp_replace(lower(public.unaccent('public.unaccent', coalesce(t, ''))), '[^a-z0-9]', '', 'g')
$$;
-- Solo los dígitos de un teléfono, sin prefijo +34 ('691 93 45 36' = '691934536')
create or replace function public.clave_telefono(t text) returns text language sql immutable as $$
  select nullif(right(regexp_replace(coalesce(t, ''), '\D', '', 'g'), 9), '')
$$;

create table public.empresas (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (btrim(nombre) <> ''),
  tipo text not null default 'constructora' check (tipo in ('constructora', 'promotora', 'ambas')),
  provincia_codigo character(2) references public.provincias(codigo),
  creado_por uuid default auth.uid() references public.comerciales(id) on update cascade on delete set null,
  creado_en timestamptz not null default now()
);
create unique index empresas_clave_unica on public.empresas (public.clave_nombre(nombre));

create table public.contactos (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (btrim(nombre) <> ''),
  telefono text,
  email text,
  cargo text not null default 'Jefe de obra',
  empresa_id uuid references public.empresas(id) on delete set null,
  creado_por uuid default auth.uid() references public.comerciales(id) on update cascade on delete set null,
  creado_en timestamptz not null default now()
);
create index contactos_empresa on public.contactos (empresa_id);
create index contactos_telefono on public.contactos (public.clave_telefono(telefono));

alter table public.obras
  add column promotora_id uuid references public.empresas(id) on delete set null,
  add column constructora_id uuid references public.empresas(id) on delete set null,
  add column jefe_id uuid references public.contactos(id) on delete set null;
create index obras_promotora on public.obras (promotora_id);
create index obras_constructora on public.obras (constructora_id);
create index obras_jefe on public.obras (jefe_id);

-- Parejas que un admin ha marcado como «son distintos»: no se vuelven a proponer
create table public.directorio_distintos (
  tipo text not null check (tipo in ('empresa', 'contacto')),
  a uuid not null,
  b uuid not null,
  primary key (tipo, a, b)
);

-- ───────── Paso de los datos de texto al directorio ─────────
-- rellenar_directorio(): crea empresas y contactos a partir del texto de las obras que aún no están enlazadas
-- y las enlaza. Sirve para el paso inicial y para después de cada volcado de producción (neon/copiar-datos.mjs).
-- No toca la fecha de «Actualizada» de las obras.
create or replace function public.rellenar_directorio() returns void
language plpgsql security definer set search_path to 'public' as $$
begin
  alter table obras disable trigger trg_obras_proteger;

  -- Empresas: una por nombre (sin distinguir mayúsculas, acentos ni signos), con la grafía más usada
  -- (y mejor sin TODO MAYÚSCULAS); tipo según aparezca como constructora, promotora o ambas
  with nombres as (
    select btrim(constructora) nombre, 'c' rol, provincia_codigo from obras where btrim(coalesce(constructora, '')) <> ''
    union all
    select btrim(promotora), 'p', provincia_codigo from obras where btrim(coalesce(promotora, '')) <> ''
  ), grafias as (
    select clave_nombre(nombre) clave, nombre, count(*) n from nombres group by 1, 2
  ), mejor as (
    select distinct on (clave) clave, nombre from grafias order by clave, n desc, (nombre = upper(nombre)), nombre
  ), roles as (
    select clave_nombre(nombre) clave, bool_or(rol = 'c') es_c, bool_or(rol = 'p') es_p,
           mode() within group (order by provincia_codigo) provincia
    from nombres group by 1
  )
  insert into empresas (nombre, tipo, provincia_codigo, creado_por)
  select m.nombre, case when r.es_c and r.es_p then 'ambas' when r.es_p then 'promotora' else 'constructora' end, r.provincia, null
  from mejor m join roles r using (clave)
  on conflict (clave_nombre(nombre)) do nothing;

  update obras o set constructora_id = e.id from empresas e
  where o.constructora_id is null and btrim(coalesce(o.constructora, '')) <> '' and clave_nombre(o.constructora) = clave_nombre(e.nombre);
  update obras o set promotora_id = e.id from empresas e
  where o.promotora_id is null and btrim(coalesce(o.promotora, '')) <> '' and clave_nombre(o.promotora) = clave_nombre(e.nombre);

  -- Contactos: uno por (nombre, teléfono). Mismo nombre con teléfonos distintos = personas distintas;
  -- mismo teléfono con nombres distintos se propone luego como posible duplicado.
  create temp table origen on commit drop as
    select o.id obra_id, btrim(o.jefe_obra) nombre, clave_nombre(o.jefe_obra) clave,
           coalesce(clave_telefono(substring(o.contacto from '(\+?[0-9][0-9 .-]{7,}[0-9])')), '') tel_key,
           lower(substring(o.contacto from '([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})')) email,
           o.constructora_id, o.creado_en
    from obras o where o.jefe_id is null and btrim(coalesce(o.jefe_obra, '')) <> '';

  insert into contactos (nombre, telefono, email, empresa_id, creado_por)
  select initcap((array_agg(nombre order by length(nombre) desc, creado_en desc))[1]),
         case when tel_key = '' then null else substr(tel_key, 1, 3) || ' ' || substr(tel_key, 4, 3) || ' ' || substr(tel_key, 7, 3) end,
         (array_agg(email order by creado_en desc) filter (where email is not null))[1],
         mode() within group (order by constructora_id), null
  from origen g
  where not exists (select 1 from contactos c where clave_nombre(c.nombre) = g.clave and coalesce(clave_telefono(c.telefono), '') = g.tel_key)
  group by clave, tel_key;

  update obras o set jefe_id = c.id
  from origen g join contactos c on clave_nombre(c.nombre) = g.clave and coalesce(clave_telefono(c.telefono), '') = g.tel_key
  where o.id = g.obra_id;

  alter table obras enable trigger trg_obras_proteger;
end;
$$;
revoke execute on function public.rellenar_directorio() from public, anonymous, authenticated;

select public.rellenar_directorio();

-- ───────── Posibles duplicados y unificación (solo admins) ─────────

create or replace function public.duplicados_directorio()
returns table (tipo text, a uuid, b uuid, motivo text)
language sql stable security definer set search_path to 'public' as $$
  select 'empresa', x.id, y.id,
         case when clave_nombre(x.nombre) = clave_nombre(y.nombre) then 'Mismo nombre' else 'Se escriben casi igual' end
  from empresas x join empresas y on x.id < y.id
  where length(clave_nombre(x.nombre)) >= 5
    and levenshtein(clave_nombre(x.nombre), clave_nombre(y.nombre)) <= 1
    and not exists (select 1 from directorio_distintos d where d.tipo = 'empresa' and d.a = x.id and d.b = y.id)
  union all
  select 'contacto', x.id, y.id,
         case when x.telefono is not null and clave_telefono(x.telefono) = clave_telefono(y.telefono) then 'Mismo teléfono' else 'Mismo correo' end
  from contactos x join contactos y on x.id < y.id
  where ((clave_telefono(x.telefono) is not null and clave_telefono(x.telefono) = clave_telefono(y.telefono))
      or (x.email is not null and lower(x.email) = lower(y.email)))
    and not exists (select 1 from directorio_distintos d where d.tipo = 'contacto' and d.a = x.id and d.b = y.id)
$$;

create or replace function public.unificar_empresas(p_queda uuid, p_quita uuid) returns void
language plpgsql security definer set search_path to 'public' as $$
declare v empresas;
begin
  if not es_admin() then raise exception 'Solo los administradores pueden unificar'; end if;
  select * into v from empresas where id = p_queda;
  update obras set constructora_id = p_queda, constructora = v.nombre where constructora_id = p_quita;
  update obras set promotora_id = p_queda, promotora = v.nombre where promotora_id = p_quita;
  update contactos set empresa_id = p_queda where empresa_id = p_quita;
  update empresas set tipo = 'ambas'
    where id = p_queda and tipo <> (select tipo from empresas where id = p_quita);
  delete from directorio_distintos where tipo = 'empresa' and (a = p_quita or b = p_quita);
  delete from empresas where id = p_quita;
end;
$$;

create or replace function public.unificar_contactos(p_queda uuid, p_quita uuid) returns void
language plpgsql security definer set search_path to 'public' as $$
declare q contactos;
begin
  if not es_admin() then raise exception 'Solo los administradores pueden unificar'; end if;
  select * into q from contactos where id = p_quita;
  update contactos set telefono = coalesce(telefono, q.telefono), email = coalesce(email, q.email), empresa_id = coalesce(empresa_id, q.empresa_id)
    where id = p_queda;
  update obras set jefe_id = p_queda, jefe_obra = (select nombre from contactos where id = p_queda) where jefe_id = p_quita;
  delete from directorio_distintos where tipo = 'contacto' and (a = p_quita or b = p_quita);
  delete from contactos where id = p_quita;
end;
$$;

create or replace function public.marcar_distintos(p_tipo text, p_a uuid, p_b uuid) returns void
language plpgsql security definer set search_path to 'public' as $$
begin
  if not es_admin() then raise exception 'Solo los administradores pueden revisar duplicados'; end if;
  insert into directorio_distintos values (p_tipo, least(p_a, p_b), greatest(p_a, p_b)) on conflict do nothing;
end;
$$;

-- ───────── Seguridad ─────────

alter table public.empresas enable row level security;
alter table public.contactos enable row level security;
alter table public.directorio_distintos enable row level security;

-- Todo el equipo consulta y añade; editar, quien lo creó o un admin; borrar, solo admin
create policy "empresas: ver" on public.empresas for select to authenticated using (true);
create policy "empresas: crear" on public.empresas for insert to authenticated with check (true);
create policy "empresas: editar" on public.empresas for update to authenticated using (es_admin() or creado_por = auth.uid()) with check (true);
create policy "empresas: borrar" on public.empresas for delete to authenticated using (es_admin());
create policy "contactos: ver" on public.contactos for select to authenticated using (true);
create policy "contactos: crear" on public.contactos for insert to authenticated with check (true);
create policy "contactos: editar" on public.contactos for update to authenticated using (es_admin() or creado_por = auth.uid()) with check (true);
create policy "contactos: borrar" on public.contactos for delete to authenticated using (es_admin());
create policy "distintos: admin" on public.directorio_distintos for all to authenticated using (es_admin()) with check (es_admin());

grant select, insert, update, delete on public.empresas, public.contactos, public.directorio_distintos to authenticated;
grant execute on function public.duplicados_directorio(), public.unificar_empresas(uuid, uuid), public.unificar_contactos(uuid, uuid),
  public.marcar_distintos(text, uuid, uuid), public.clave_nombre(text), public.clave_telefono(text) to authenticated;
revoke all on public.empresas, public.contactos, public.directorio_distintos from anonymous;
