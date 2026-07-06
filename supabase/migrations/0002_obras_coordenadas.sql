-- Coordenadas geográficas (lat/lng) de cada obra, para situarla como punto en el mapa.
-- Nullable: si la dirección no se puede geocodificar, el mapa cae al centroide de la provincia.
alter table public.obras
  add column if not exists latitud  double precision,
  add column if not exists longitud double precision;

comment on column public.obras.latitud  is 'Latitud WGS84 geocodificada desde la dirección (aprox.).';
comment on column public.obras.longitud is 'Longitud WGS84 geocodificada desde la dirección (aprox.).';
