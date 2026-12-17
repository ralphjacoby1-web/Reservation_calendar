-- Avisos: reservas que Airbnb / Booking todavía no leyeron.
-- Pegar completo en Supabase → SQL Editor → Run. Se puede volver a correr sin error.

-- Última vez que cada plataforma leyó nuestro link de exportación de cada propiedad.
-- Lo escribe solo el servidor cuando Airbnb o Booking piden /api/ical/<token>/<plataforma>.ics
create table if not exists public.ical_export_fetches (
  property_id     uuid not null references public.properties(id) on delete cascade,
  platform        text not null check (platform in ('airbnb', 'booking')),
  last_fetched_at timestamptz not null default now(),
  user_agent      text,
  primary key (property_id, platform)
);

alter table public.ical_export_fetches enable row level security;
drop policy if exists "usuarios logueados leen" on public.ical_export_fetches;
create policy "usuarios logueados leen" on public.ical_export_fetches for select to authenticated using (true);

-- Cuándo cambió por última vez lo que se exporta de una reserva (fechas, propiedad o estado).
-- No usamos updated_at porque cambia también al editar notas o el teléfono.
alter table public.bookings add column if not exists export_changed_at timestamptz not null default now();

create or replace function public.set_export_changed_at() returns trigger
language plpgsql as $$
begin
  if tg_op = 'INSERT'
     or new.check_in is distinct from old.check_in
     or new.check_out is distinct from old.check_out
     or new.property_id is distinct from old.property_id
     or new.status is distinct from old.status then
    new.export_changed_at := now();
  end if;
  return new;
end;
$$;

drop trigger if exists bookings_export_changed_at on public.bookings;
create trigger bookings_export_changed_at before insert or update on public.bookings
  for each row execute function public.set_export_changed_at();

-- Permisos. Los proyectos nuevos de Supabase no los dan solos.
grant select on public.ical_export_fetches to authenticated;
grant select, insert, update, delete on public.ical_export_fetches to service_role;
grant select, insert, update, delete on public.bookings to authenticated, service_role;
