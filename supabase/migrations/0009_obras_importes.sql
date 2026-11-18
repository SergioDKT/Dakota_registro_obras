-- Importe ofertado a la obra y importe final con el que se ganó (puede ser mayor o menor).
alter table public.obras
  add column if not exists importe_ofertado numeric(12,2) check (importe_ofertado >= 0),
  add column if not exists importe_ganado   numeric(12,2) check (importe_ganado >= 0);

comment on column public.obras.importe_ofertado is 'Importe ofertado a la obra (€).';
comment on column public.obras.importe_ganado   is 'Importe final con el que se ganó la obra (€). Solo se rellena si estado_registro = ganada.';
