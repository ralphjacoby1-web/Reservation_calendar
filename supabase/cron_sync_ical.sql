-- Sincronización automática cada 30 minutos (Fase 2).
-- Antes de correrlo, reemplazar las DOS cosas marcadas con <<< >>> (borrando también los <<< >>>
-- y dejando las comillas simples):
--   1. La dirección de la app en Vercel, sin barra al final. Ej: 'https://reservas-abc.vercel.app'
--   2. El mismo valor que cargaste en Vercel como CRON_SECRET. Ej: 'k3j4h5...'
-- Después: Supabase → SQL Editor → New query → pegar → Run.
-- Se puede volver a correr (por ejemplo si cambiás el secreto): reemplaza la tarea anterior.

create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule(
  'sync-ical',          -- nombre de la tarea
  '7,37 * * * *',       -- cada 30 minutos (a los 7 y a los 37 de cada hora)
  $job$
  select net.http_post(
    url := '<<<https://TU-APP.vercel.app>>>' || '/api/cron/sync-ical',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || '<<<TU_CRON_SECRET>>>'
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  );
  $job$
);

-- Para ver que quedó programada:
--   select jobname, schedule, active from cron.job;
-- Para ver las últimas ejecuciones:
--   select status, start_time, return_message from cron.job_run_details order by start_time desc limit 5;
-- Para ver qué respondió la app:
--   select status_code, content from net._http_response order by created desc limit 5;
-- Para apagarla:
--   select cron.unschedule('sync-ical');
--
-- Si la tarea ya estaba creada (cada hora) y solo querés pasarla a cada 30 minutos,
-- alcanza con esto (no hace falta volver a poner la dirección ni el secreto):
--   select cron.alter_job((select jobid from cron.job where jobname = 'sync-ical'), schedule := '7,37 * * * *');
