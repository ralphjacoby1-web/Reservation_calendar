-- Fase 2: sincronización iCal con Airbnb y Booking.
-- Pegar completo en Supabase → SQL Editor → Run. Se puede volver a correr sin error.
-- (Las tablas ical_sources y sync_runs ya existen desde 0001.)

-- Para guardar el texto original del evento (ayuda a entender qué mandó la plataforma).
alter table public.bookings add column if not exists external_summary text;

-- Una fuente nueva arranca sin errores; esto deja ver cuándo se cargó.
alter table public.ical_sources add column if not exists created_at timestamptz not null default now();

create index if not exists sync_runs_source_idx on public.sync_runs (source_id, started_at desc);

-- Aplica los eventos ya leídos de un .ics a la tabla de reservas, todo junto.
--   p_events: [{ "uid": "...", "check_in": "2027-01-10", "check_out": "2027-01-14",
--               "name": "Airbnb HM123", "summary": "Reserved", "is_block": false }, ...]
--   p_today:  hoy en Argentina. Solo se cancelan reservas que todavía no terminaron.
-- Reglas:
--   * Nueva o con fechas cambiadas: se intenta como 'confirmada'; si choca con otra
--     reserva confirmada de la misma propiedad, queda como 'conflicto' (no se pierde).
--   * Un bloqueo de la plataforma ("Not available") que se pisa con otra reserva no se
--     muestra: suele ser el eco de nuestras propias reservas exportadas.
--   * Un evento con exactamente las mismas fechas que una reserva confirmada de OTRO
--     origen (manual u otra plataforma) también se toma como eco: es una reserva que
--     nosotros le mandamos a la plataforma y ella la devuelve como fecha bloqueada.
--   * El nombre solo se pone al crearla: si se edita a mano, la sincronización no lo pisa.
--   * Las que ya no vienen en el archivo (y no terminaron) pasan a 'cancelada'.
create or replace function public.apply_ical_events(p_source_id uuid, p_events jsonb, p_today date)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  src       public.ical_sources;
  ev        jsonb;
  ex        public.bookings;
  v_uid     text;
  v_in      date;
  v_out     date;
  v_block   boolean;
  v_echo    boolean;
  v_overlap boolean;
  v_status  text;
  v_uids    text[] := '{}';
  n_new     int := 0;
  n_changed int := 0;
  n_removed int := 0;
  n_skipped int := 0;
  n_removed_tmp int;
begin
  -- Si dos sincronizaciones de la misma fuente arrancan juntas, la segunda espera.
  perform pg_advisory_xact_lock(hashtext(p_source_id::text));

  select * into src from public.ical_sources where id = p_source_id;
  if not found then
    raise exception 'No existe la fuente iCal %', p_source_id;
  end if;

  for ev in select * from jsonb_array_elements(coalesce(p_events, '[]'::jsonb)) loop
    v_uid   := ev ->> 'uid';
    v_in    := (ev ->> 'check_in')::date;
    v_out   := (ev ->> 'check_out')::date;
    v_block := coalesce((ev ->> 'is_block')::boolean, false);
    if v_uid is null or v_in is null or v_out is null or v_out <= v_in then
      continue;
    end if;

    select * into ex from public.bookings
     where property_id = src.property_id and source = src.platform and external_uid = v_uid;

    -- ¿Choca con otra reserva confirmada de la propiedad (que no sea esta misma)?
    select exists (
      select 1 from public.bookings b
       where b.property_id = src.property_id and b.status = 'confirmada'
         and b.id is distinct from ex.id
         and daterange(b.check_in, b.check_out, '[)') && daterange(v_in, v_out, '[)')
    ) into v_overlap;
    select exists (
      select 1 from public.bookings b
       where b.property_id = src.property_id and b.status = 'confirmada' and b.source <> src.platform
         and b.check_in = v_in and b.check_out = v_out
    ) into v_echo;

    if v_echo or (v_block and v_overlap) then
      -- Eco o bloqueo redundante: no se muestra (si estaba guardado, se cancela).
      n_skipped := n_skipped + 1;
      if ex.id is not null and ex.status <> 'cancelada' then
        update public.bookings set status = 'cancelada' where id = ex.id;
      end if;
      continue;
    end if;

    v_uids := v_uids || v_uid;
    v_status := case when v_overlap then 'conflicto' else 'confirmada' end;

    if ex.id is null then
      insert into public.bookings
        (property_id, check_in, check_out, source, guest_name, external_uid, external_summary, status)
      values
        (src.property_id, v_in, v_out, src.platform,
         coalesce(nullif(trim(ev ->> 'name'), ''), initcap(src.platform)),
         v_uid, ev ->> 'summary', v_status);
      n_new := n_new + 1;
    elsif ex.check_in <> v_in or ex.check_out <> v_out or ex.status <> v_status
          or ex.external_summary is distinct from (ev ->> 'summary') then
      update public.bookings
         set check_in = v_in, check_out = v_out, status = v_status, external_summary = ev ->> 'summary'
       where id = ex.id;
      n_changed := n_changed + 1;
    end if;
  end loop;

  -- Las que ya no están en el archivo: canceladas (salvo las que ya terminaron).
  update public.bookings
     set status = 'cancelada'
   where property_id = src.property_id and source = src.platform
     and status <> 'cancelada' and check_out > p_today
     and external_uid is not null and not (external_uid = any (v_uids));
  get diagnostics n_removed_tmp = row_count;
  n_removed := n_removed_tmp;

  update public.ical_sources set last_synced_at = now(), last_error = null where id = p_source_id;
  insert into public.sync_runs (source_id, ok, imported, removed)
  values (p_source_id, true, n_new + n_changed, n_removed);

  return jsonb_build_object('new', n_new, 'changed', n_changed, 'removed', n_removed, 'skipped', n_skipped);
end;
$$;

-- Solo el servidor (clave secreta) puede correr la sincronización.
revoke all on function public.apply_ical_events(uuid, jsonb, date) from public;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke all on function public.apply_ical_events(uuid, jsonb, date) from anon';
  end if;
  revoke all on function public.apply_ical_events(uuid, jsonb, date) from authenticated;
end;
$$;
grant execute on function public.apply_ical_events(uuid, jsonb, date) to service_role;

-- Permisos de tablas. Los proyectos nuevos de Supabase no los dan solos.
grant usage on schema public to authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to authenticated, service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;
