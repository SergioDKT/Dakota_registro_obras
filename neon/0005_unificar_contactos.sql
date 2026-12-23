-- Prototipo Palermo en Neon: unificar dos contactos cualesquiera (no solo los que se proponen como duplicados).
-- Comprueba que son dos contactos distintos que existen, y las obras traspasadas toman también el teléfono y el correo
-- del que se queda (mismo formato que textoContacto() en la app). Si no tiene ninguno, conservan el texto que tenían.
create or replace function public.unificar_contactos(p_queda uuid, p_quita uuid) returns void
language plpgsql security definer set search_path to 'public' as $$
declare q contactos;
begin
  if not es_admin() then raise exception 'Solo los administradores pueden unificar'; end if;
  if (select count(*) from contactos where id in (p_queda, p_quita)) <> 2 then
    raise exception 'Hacen falta dos contactos distintos que sigan en el directorio';
  end if;
  select * into q from contactos where id = p_quita;
  update contactos set telefono = coalesce(telefono, q.telefono), email = coalesce(email, q.email), empresa_id = coalesce(empresa_id, q.empresa_id)
    where id = p_queda;
  update obras o set jefe_id = c.id, jefe_obra = c.nombre,
      contacto = coalesce(nullif(concat_ws(' · ', nullif(c.telefono, ''), nullif(c.email, '')), ''), o.contacto)
    from contactos c where c.id = p_queda and o.jefe_id = p_quita;
  delete from directorio_distintos where tipo = 'contacto' and (a = p_quita or b = p_quita);
  delete from contactos where id = p_quita;
end;
$$;
