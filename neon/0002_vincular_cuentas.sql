-- Prototipo Palermo en Neon: enlazar cada cuenta de Neon Auth con su comercial.
-- Neon Auth da ids nuevos (las contraseñas no se pueden traspasar desde Supabase y las cuentas se crean de nuevo).
-- Al iniciar sesión, la app llama a vincular_mi_cuenta(): si el usuario aún no tiene comercial con su id,
-- se busca el comercial con su mismo email y se le pone el id nuevo. Las claves en cascada (0001) arrastran
-- sus obras, visitas, provincias y equipo. Nunca crea comerciales: un email desconocido se queda sin acceso.

-- El disparador que protege comercial_id en obras deja pasar este cambio (y solo este)
create or replace function public.obras_proteger_campos() returns trigger language plpgsql as $$
begin
  new.actualizado_en := now();
  new.creado_en := old.creado_en;
  if coalesce(current_setting('app.vinculando_cuenta', true), '') <> '1' then
    new.comercial_id := old.comercial_id;
  end if;
  return new;
end;
$$;

create or replace function public.vincular_mi_cuenta() returns void
language plpgsql security definer set search_path to 'public' as $$
declare
  v_email text;
  v_rol text;
begin
  if auth.uid() is null or exists (select 1 from comerciales where id = auth.uid()) then
    return;
  end if;
  select email into v_email from neon_auth."user" where id = auth.uid();
  if v_email is null then
    return;
  end if;
  perform set_config('app.vinculando_cuenta', '1', true);
  update comerciales set id = auth.uid() where lower(email) = lower(v_email) returning rol into v_rol;
  perform set_config('app.vinculando_cuenta', '', true);
  -- Los administradores de la app lo son también en Neon Auth (para crear usuarios y poner contraseñas desde Roles)
  if v_rol = 'admin' then
    update neon_auth."user" set role = 'admin' where id = auth.uid();
  end if;
end;
$$;

revoke execute on function public.vincular_mi_cuenta() from public, anonymous;
grant execute on function public.vincular_mi_cuenta() to authenticated;
