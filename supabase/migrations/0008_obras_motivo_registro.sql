-- Anotación libre sobre el estado del registro: por qué la obra se ganó o se perdió.
alter table public.obras
  add column if not exists motivo_registro text;

comment on column public.obras.motivo_registro is 'Motivo del estado del registro (por qué se ganó o se perdió la obra).';
