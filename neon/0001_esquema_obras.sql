-- Prototipo Palermo en Neon: esquema de Registro de Obras (copia del de Supabase, solo lo de obras).
-- Diferencias con Supabase:
--  · comerciales.id ya no referencia auth.users: el disparador de neon_auth."user" (0002) crea o enlaza
--    al comercial por email. Las claves que apuntan a comerciales se actualizan en cascada (ON UPDATE CASCADE)
--    para poder cambiar su id al nuevo id de Neon Auth.
--  · Sin el aviso por correo al crear una obra (notify_obra_insert): el prototipo nunca envía correos reales.
--  · auth.uid() la da Neon (pg_session_jwt) a partir del JWT de Neon Auth: las políticas son las mismas.

create table public.provincias (
  codigo character(2) primary key,
  nombre text not null
);

create table public.comerciales (
  id uuid primary key,
  nombre text not null,
  email text not null unique,
  rol text not null default 'comercial' check (rol in ('comercial', 'admin', 'area_manager')),
  activo boolean not null default true,
  creado_en timestamptz not null default now(),
  preferencias jsonb not null default '{}'::jsonb,
  color text,
  area_manager_id uuid references public.comerciales(id) on delete set null on update cascade,
  notificaciones text check (notificaciones in ('ninguna', 'todas', 'area'))
);

create table public.comercial_provincias (
  comercial_id uuid not null references public.comerciales(id) on delete cascade on update cascade,
  provincia_codigo character(2) not null references public.provincias(codigo),
  primary key (comercial_id, provincia_codigo)
);

create sequence public.obras_ref_seq;

create table public.obras (
  id uuid primary key default gen_random_uuid(),
  nombre_obra text not null,
  jefe_obra text,
  direccion text,
  codigo_postal character(5),
  provincia_codigo character(2) not null references public.provincias(codigo),
  contacto text,
  productos_prescritos text,
  plazo_ejecucion text,
  almacen_sugerido text,
  fecha_visita date,
  foto_url text,
  notas text,
  estado_obra text,
  estado_registro text not null default 'activa' check (estado_registro in ('activa', 'ganada', 'perdida')),
  comercial_id uuid not null references public.comerciales(id) on update cascade,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  referencia text unique default ('DAO-' || lpad(nextval('public.obras_ref_seq')::text, 5, '0')),
  latitud double precision,
  longitud double precision,
  promotora text,
  constructora text,
  motivo_registro text,
  importe_ofertado numeric(12,2) check (importe_ofertado >= 0),
  importe_ganado numeric(12,2) check (importe_ganado >= 0)
);
create index idx_obras_provincia on public.obras (provincia_codigo);
create index idx_obras_comercial on public.obras (comercial_id);
create index idx_obras_creado_en on public.obras (creado_en desc);

create table public.visitas (
  id uuid primary key default gen_random_uuid(),
  obra_id uuid not null references public.obras(id) on delete cascade,
  comercial_id uuid not null default auth.uid() references public.comerciales(id) on update cascade,
  fecha date not null,
  con_quien text,
  resultado text,
  creado_en timestamptz not null default now()
);
create index visitas_obra_fecha_idx on public.visitas (obra_id, fecha);

-- ───────── Funciones (idénticas a Supabase) ─────────

create function public.es_admin() returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from comerciales where id = auth.uid() and rol = 'admin' and activo = true);
$$;

create function public.mis_provincias() returns setof character language sql stable security definer set search_path to 'public' as $$
  select provincia_codigo from comercial_provincias where comercial_id = auth.uid();
$$;

create function public.comparte_provincia(target_id uuid) returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists (
    select 1 from comercial_provincias mia
    join comercial_provincias suya on suya.provincia_codigo = mia.provincia_codigo
    where mia.comercial_id = auth.uid() and suya.comercial_id = target_id
  );
$$;

create function public.autor_en_mi_zona(target_id uuid) returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists (
    select 1 from obras o
    join comercial_provincias cp on cp.provincia_codigo = o.provincia_codigo
    where o.comercial_id = target_id and cp.comercial_id = auth.uid()
  );
$$;

create function public.es_de_mi_equipo(p_comercial uuid) returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists (
    select 1 from comerciales c
    join comerciales am on am.id = c.area_manager_id
    where c.id = p_comercial and am.id = auth.uid() and am.rol = 'area_manager' and am.activo
  )
$$;

create function public.siguiente_color_comercial() returns text language plpgsql security definer set search_path to 'public' as $$
declare
  paleta text[] := array['#DC2626','#059669','#D97706','#7C3AED','#DB2777','#0891B2','#65A30D','#EA580C','#4F46E5','#0D9488','#B45309','#9333EA'];
  usados text[];
  candidato text;
  total_comerciales int;
begin
  select coalesce(array_agg(color), array[]::text[]) into usados from public.comerciales where rol = 'comercial' and color is not null;
  foreach candidato in array paleta loop
    if not (candidato = any(usados)) then return candidato; end if;
  end loop;
  select count(*) into total_comerciales from public.comerciales where rol = 'comercial';
  return paleta[(coalesce(total_comerciales, 0) % array_length(paleta, 1)) + 1];
end;
$$;

create function public.actualizar_mis_preferencias(prefs jsonb) returns void language plpgsql security definer set search_path to 'public' as $$
begin
  update comerciales set preferencias = prefs where id = auth.uid();
end;
$$;

create function public.obras_por_provincia() returns table(provincia_codigo text, provincia_nombre text, total bigint)
language sql stable set search_path to 'public' as $$
  select p.codigo, p.nombre, count(o.id) from public.provincias p
  left join public.obras o on o.provincia_codigo = p.codigo
  group by p.codigo, p.nombre order by p.codigo;
$$;

create function public.obras_proteger_campos() returns trigger language plpgsql as $$
begin
  new.actualizado_en := now();
  new.creado_en := old.creado_en;
  new.comercial_id := old.comercial_id;
  return new;
end;
$$;
create trigger trg_obras_proteger before update on public.obras for each row execute function public.obras_proteger_campos();

create function public.sync_fecha_visita() returns trigger language plpgsql security definer set search_path to 'public' as $$
declare v_obra_id uuid := coalesce(new.obra_id, old.obra_id);
begin
  update obras set fecha_visita = (select max(fecha) from visitas where obra_id = v_obra_id) where id = v_obra_id;
  return null;
end;
$$;
create trigger trg_sync_fecha_visita after insert or delete or update on public.visitas for each row execute function public.sync_fecha_visita();

-- ───────── Seguridad por filas (idéntica a Supabase) ─────────

alter table public.provincias enable row level security;
alter table public.comerciales enable row level security;
alter table public.comercial_provincias enable row level security;
alter table public.obras enable row level security;
alter table public.visitas enable row level security;

create policy "provincias lectura" on public.provincias for select to authenticated using (true);

create policy "comerciales: gestiona admin" on public.comerciales for all to authenticated using (es_admin()) with check (es_admin());
create policy "comerciales: ver propia o admin" on public.comerciales for select to authenticated using (id = auth.uid() or es_admin());
create policy "comerciales: ver companeros de provincia" on public.comerciales for select to authenticated using (comparte_provincia(id));
create policy "comerciales: ver autor de obra en mi zona" on public.comerciales for select to authenticated using (autor_en_mi_zona(id));
create policy "comerciales: ver mi equipo" on public.comerciales for select to authenticated using (es_de_mi_equipo(id));

create policy "asignaciones: gestiona admin" on public.comercial_provincias for all to authenticated using (es_admin()) with check (es_admin());
create policy "asignaciones: ver propia o admin" on public.comercial_provincias for select to authenticated using (comercial_id = auth.uid() or es_admin());

create policy "obras: ver provincias propias o admin" on public.obras for select to authenticated using (es_admin() or provincia_codigo in (select mis_provincias()));
create policy "obras: ver las de mi equipo" on public.obras for select to authenticated using (es_de_mi_equipo(comercial_id));
create policy "obras: registrar en provincias propias" on public.obras for insert to authenticated
  with check (comercial_id = auth.uid() and (es_admin() or provincia_codigo in (select mis_provincias())));
create policy "obras: editar propias o admin" on public.obras for update to authenticated
  using (comercial_id = auth.uid() or es_admin()) with check (comercial_id = auth.uid() or es_admin());
create policy "obras: borra admin" on public.obras for delete to authenticated using (es_admin());

create policy "visitas: ver si veo la obra" on public.visitas for select to authenticated
  using (exists (select 1 from obras o where o.id = visitas.obra_id));
create policy "visitas: insertar en obra propia o admin" on public.visitas for insert to authenticated
  with check (comercial_id = auth.uid() and exists (select 1 from obras o where o.id = visitas.obra_id and (o.comercial_id = auth.uid() or es_admin())));
create policy "visitas: borrar en obra propia o admin" on public.visitas for delete to authenticated
  using (exists (select 1 from obras o where o.id = visitas.obra_id and (o.comercial_id = auth.uid() or es_admin())));

-- ───────── Permisos para la Data API (rol authenticated; anonymous sin acceso) ─────────

grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on all functions in schema public to authenticated;
revoke all on all tables in schema public from anonymous;
