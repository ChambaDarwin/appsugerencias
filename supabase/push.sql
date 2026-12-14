-- Ejecutar en Supabase > SQL Editor
create table if not exists public.push_suscripciones (
  endpoint text primary key,           -- el "token" del dispositivo
  uid text not null,                   -- uid de Firebase Auth
  barrio text not null,
  suscripcion jsonb not null,
  actualizado timestamptz not null default now()
);
create index if not exists push_suscripciones_uid on public.push_suscripciones (uid);
create index if not exists push_suscripciones_barrio on public.push_suscripciones (barrio);

-- Evita avisos repetidos (p. ej. poner y quitar "Me gusta" varias veces)
create table if not exists public.push_enviados (
  clave text primary key,
  creado timestamptz not null default now()
);

-- RLS activado y SIN políticas: el navegador no puede leer ni escribir.
-- Solo la Edge Function (service role) accede.
alter table public.push_suscripciones enable row level security;
alter table public.push_enviados enable row level security;
