-- Al insertar una obra, notifica de forma asíncrona a la edge function
-- "notificar-obra", que envía un email a los administradores relevantes
-- (ver supabase/functions/notificar-obra/index.ts). Requiere la extensión
-- pg_net, ya habilitada en el proyecto.
create or replace function public.notify_obra_insert()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
begin
  perform net.http_post(
    url     := 'https://liymwozdvsvbqbzvdust.supabase.co/functions/v1/notificar-obra',
    headers := jsonb_build_object('Content-Type', 'application/json'),
    body    := jsonb_build_object(
      'type',  'INSERT',
      'table', 'obras',
      'record', jsonb_build_object(
        'id',               new.id,
        'nombre_obra',      new.nombre_obra,
        'provincia_codigo', new.provincia_codigo,
        'comercial_id',     new.comercial_id,
        'direccion',        new.direccion,
        'fecha_visita',     new.fecha_visita
      )
    )
  );
  return new;
end;
$function$;

drop trigger if exists on_obra_insert_notify on public.obras;

create trigger on_obra_insert_notify
  after insert on public.obras
  for each row
  execute function notify_obra_insert();
