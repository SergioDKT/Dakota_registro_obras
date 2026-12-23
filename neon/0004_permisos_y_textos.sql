-- Prototipo Palermo en Neon: arreglos de la revisión de código.

-- ───────── 1. Un usuario de baja (o una cuenta sin comercial) no accede a nada ─────────
-- Políticas restrictivas: se suman a las que ya hay, así que ninguna de ellas puede saltárselo.
create or replace function public.estoy_activo() returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from comerciales where id = auth.uid() and activo);
$$;

create policy "solo activos" on public.comerciales as restrictive for all to authenticated using ((select estoy_activo())) with check ((select estoy_activo()));
create policy "solo activos" on public.comercial_provincias as restrictive for all to authenticated using ((select estoy_activo())) with check ((select estoy_activo()));
create policy "solo activos" on public.obras as restrictive for all to authenticated using ((select estoy_activo())) with check ((select estoy_activo()));
create policy "solo activos" on public.visitas as restrictive for all to authenticated using ((select estoy_activo())) with check ((select estoy_activo()));
create policy "solo activos" on public.empresas as restrictive for all to authenticated using ((select estoy_activo())) with check ((select estoy_activo()));
create policy "solo activos" on public.contactos as restrictive for all to authenticated using ((select estoy_activo())) with check ((select estoy_activo()));

-- ───────── 2. El administrador de Neon Auth es siempre el mismo que el de la app ─────────
-- Al cambiar el rol, dar de baja o enlazar la cuenta (cambio de id), en la misma operación: o van los dos o ninguno.
create or replace function public.sync_rol_neon_auth() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  update neon_auth."user" set role = case when new.rol = 'admin' and new.activo then 'admin' else 'user' end where id = new.id;
  return null;
end;
$$;
create trigger trg_sync_rol_neon_auth after insert or update of id, rol, activo on public.comerciales
  for each row execute function public.sync_rol_neon_auth();

-- vincular_mi_cuenta() ya no toca el rol: lo hace el disparador al cambiar el id
create or replace function public.vincular_mi_cuenta() returns void
language plpgsql security definer set search_path to 'public' as $$
declare
  v_email text;
begin
  if auth.uid() is null or exists (select 1 from comerciales where id = auth.uid()) then
    return;
  end if;
  select email into v_email from neon_auth."user" where id = auth.uid();
  if v_email is null then
    return;
  end if;
  perform set_config('app.vinculando_cuenta', '1', true);
  update comerciales set id = auth.uid() where lower(email) = lower(v_email);
  perform set_config('app.vinculando_cuenta', '', true);
end;
$$;

-- ───────── 3. Renombrar una empresa o un contacto lo cambia en todas sus obras ─────────
-- Como dueño de la base, porque quien lo edita puede no tener permiso sobre las obras de otros comerciales.
create or replace function public.sync_empresa_en_obras() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  update obras set constructora = new.nombre where constructora_id = new.id;
  update obras set promotora = new.nombre where promotora_id = new.id;
  return null;
end;
$$;
create trigger trg_sync_empresa_en_obras after update on public.empresas
  for each row when (old.nombre is distinct from new.nombre) execute function public.sync_empresa_en_obras();

-- «Contacto» de la obra con el mismo formato que textoContacto() en la app
create or replace function public.sync_contacto_en_obras() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  update obras set jefe_obra = new.nombre, contacto = nullif(concat_ws(' · ', nullif(new.telefono, ''), nullif(new.email, '')), '')
    where jefe_id = new.id;
  return null;
end;
$$;
create trigger trg_sync_contacto_en_obras after update on public.contactos
  for each row when ((old.nombre, old.telefono, old.email) is distinct from (new.nombre, new.telefono, new.email))
  execute function public.sync_contacto_en_obras();
