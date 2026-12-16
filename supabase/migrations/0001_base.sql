-- Fase 1: propiedades, reservas, pagos, perfiles y permisos.
-- Pegar completo en Supabase → SQL Editor → Run. Se puede volver a correr sin error.

create extension if not exists btree_gist;

-- ───────────── Propiedades ─────────────
create table if not exists public.properties (
  id           uuid primary key default gen_random_uuid(),
  name         text not null check (length(trim(name)) > 0),
  color        text not null default '#3b82f6',
  address      text,
  active       boolean not null default true,
  sort_order   int not null default 0,
  -- token para la URL pública de exportación iCal (Fase 2)
  export_token text not null unique default replace(gen_random_uuid()::text, '-', ''),
  created_at   timestamptz not null default now()
);

-- ───────────── Fuentes iCal (Fase 2) ─────────────
create table if not exists public.ical_sources (
  id             uuid primary key default gen_random_uuid(),
  property_id    uuid not null references public.properties(id) on delete cascade,
  platform       text not null check (platform in ('airbnb', 'booking', 'otro')),
  url            text not null,
  last_synced_at timestamptz,
  last_error     text,
  unique (property_id, platform)
);

-- ───────────── Reservas ─────────────
-- check_out es el día de salida: esa noche NO cuenta como ocupada.
create table if not exists public.bookings (
  id           uuid primary key default gen_random_uuid(),
  property_id  uuid not null references public.properties(id) on delete cascade,
  check_in     date not null,
  check_out    date not null,
  source       text not null default 'manual' check (source in ('manual', 'airbnb', 'booking', 'otro')),
  origin       text check (origin in ('directa', 'whatsapp', 'inmobiliaria')),
  guest_name   text not null check (length(trim(guest_name)) > 0),
  guest_phone  text,
  guests_count int check (guests_count > 0),
  currency     text check (currency in ('ARS', 'USD')),
  total_price  numeric(12, 2) check (total_price >= 0),
  deposit      numeric(12, 2) not null default 0 check (deposit >= 0),
  notes        text,
  external_uid text,
  status       text not null default 'confirmada' check (status in ('confirmada', 'cancelada', 'conflicto')),
  created_by   uuid references auth.users(id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  check (check_out > check_in),
  unique (property_id, source, external_uid),
  -- No se permiten dos reservas confirmadas superpuestas en la misma propiedad.
  constraint bookings_no_overlap exclude using gist (
    property_id with =,
    daterange(check_in, check_out, '[)') with &&
  ) where (status = 'confirmada')
);

create index if not exists bookings_dates_idx on public.bookings (check_in, check_out);

create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists bookings_updated_at on public.bookings;
create trigger bookings_updated_at before update on public.bookings
  for each row execute function public.set_updated_at();

-- ───────────── Pagos (Fase 3) ─────────────
create table if not exists public.payments (
  id         uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  paid_on    date not null default current_date,
  amount     numeric(12, 2) not null check (amount > 0),
  currency   text not null check (currency in ('ARS', 'USD')),
  method     text,
  notes      text,
  created_at timestamptz not null default now()
);

-- ───────────── Perfiles ─────────────
create table if not exists public.profiles (
  id        uuid primary key references auth.users(id) on delete cascade,
  email     text,
  full_name text,
  phone     text
);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;
  return new;
exception when others then
  -- Nunca bloquear la creación de un usuario por el perfil.
  raise warning 'handle_new_user (%): %', sqlstate, sqlerrm;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Perfiles de usuarios que ya existían antes de correr este script.
insert into public.profiles (id, email, full_name)
select u.id, u.email, coalesce(u.raw_user_meta_data ->> 'full_name', '')
from auth.users u
on conflict (id) do nothing;

-- ───────────── Registro de sincronizaciones (Fase 2) ─────────────
create table if not exists public.sync_runs (
  id         bigserial primary key,
  source_id  uuid references public.ical_sources(id) on delete cascade,
  started_at timestamptz not null default now(),
  ok         boolean,
  imported   int not null default 0,
  removed    int not null default 0,
  error      text
);

-- ───────────── Permisos ─────────────
-- Todos los usuarios logueados tienen los mismos permisos sobre todo.
-- Sin login no se puede leer ni escribir nada.
do $$
declare t text;
begin
  foreach t in array array['properties', 'ical_sources', 'bookings', 'payments', 'profiles', 'sync_runs'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "usuarios logueados" on public.%I', t);
    execute format(
      'create policy "usuarios logueados" on public.%I for all to authenticated using (true) with check (true)', t);
  end loop;
end;
$$;

-- Acceso de la app a las tablas. Los proyectos nuevos de Supabase ya no dan
-- estos permisos solos, y sin ellos todo falla con "permission denied".
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
