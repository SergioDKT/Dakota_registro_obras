-- Datos de promotora y constructora de la obra (campos libres de texto, opcionales).
alter table public.obras
  add column if not exists promotora    text,
  add column if not exists constructora text;

comment on column public.obras.promotora    is 'Empresa promotora/desarrolladora de la obra.';
comment on column public.obras.constructora is 'Empresa constructora encargada de la ejecución.';
