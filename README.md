# Reservation_calendar

Calendario de reservas que unifica Airbnb, Booking y reservas manuales en una sola vista, para varias propiedades y varios usuarios.

- **Stack**: Next.js + TypeScript, Supabase (Postgres + Auth), Vercel (plan gratuito).
- **Plan completo**: ver [PLAN.md](./PLAN.md) (fases, modelo de datos, criterios de aceptación).

## Estado

| Fase | Contenido | Estado |
|------|-----------|--------|
| 1 | Login, propiedades, calendario, reservas manuales | Lista |
| 2 | Importar/exportar iCal (Airbnb, Booking) | Lista para probar |
| 3 | Pagos y reportes | Pendiente |
| 4 | Diseño de interfaz | Pendiente |
| 5 | Recordatorios por WhatsApp | Pendiente |

## Puesta en marcha (una sola vez)

### 1. Supabase

1. Crear cuenta en [supabase.com](https://supabase.com) y un proyecto nuevo (región São Paulo).
2. **SQL Editor → New query**: pegar todo el contenido de [`supabase/migrations/0001_base.sql`](./supabase/migrations/0001_base.sql) y tocar **Run**. Se puede volver a correr sin problema. (`0002` solo hace falta en bases creadas con la versión anterior.)
3. **Authentication → Sign In / Providers**: desactivar *Allow new users to sign up* (los usuarios se crean desde la app).
4. **Authentication → Users → Add user → Create new user**: crear tu primer usuario con email y contraseña, tildando *Auto Confirm User*. Los demás se pueden crear después desde la pantalla *Usuarios* de la app.
5. **Administrador**: solo el administrador puede agregar o quitar usuarios (y nadie lo puede borrar desde la app). En **SQL Editor** correr, con tu email:

   ```sql
   update auth.users set raw_app_meta_data = raw_app_meta_data || '{"role": "admin"}' where email = 'TU_EMAIL';
   ```

   Para sacarle el rol a alguien: `update auth.users set raw_app_meta_data = raw_app_meta_data - 'role' where email = '...';`
6. **Project Settings → API Keys**: copiar la URL del proyecto, la *Publishable key* y la *Secret key*.

### 2. Vercel

1. Entrar a [vercel.com](https://vercel.com) con la cuenta de GitHub y tocar **Add New → Project**, elegir `Reservation_calendar`.
2. En **Environment Variables** cargar las variables de [`.env.example`](./.env.example):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `SUPABASE_SECRET_KEY`
3. **Deploy**. La app queda en `https://<nombre>.vercel.app`. Cada merge a `main` se publica solo y cada Pull Request genera un link de prueba.

### 3. Sincronización con Airbnb y Booking (Fase 2)

Se hace una sola vez. Son 4 pasos:

**a) Actualizar la base.** Supabase → **SQL Editor → New query** → pegar todo [`supabase/migrations/0003_ical_sync.sql`](./supabase/migrations/0003_ical_sync.sql) → **Run**. Se puede volver a correr sin problema.

**b) Crear el secreto del cron.** Inventá una contraseña larga (por ejemplo, 40 letras y números al azar; no uses símbolos raros). En Vercel → **Settings → Environment Variables** agregá `CRON_SECRET` con ese valor (tildando Production y Preview) y hacé **Redeploy**.

**c) Programar la sincronización cada hora.** Abrí [`supabase/cron_sync_ical.sql`](./supabase/cron_sync_ical.sql), copialo en Supabase → **SQL Editor → New query**, y antes de tocar Run reemplazá las dos partes marcadas con `<<< >>>`:
   - la dirección de la app en Vercel (la de producción, ej. `https://reservation-calendar-xyz.vercel.app`, sin barra al final),
   - el mismo `CRON_SECRET` del paso b.

   Tocá **Run**. Para comprobar que anda, esperá a que pase la hora y siete minutos, y corré en el SQL Editor:
   ```sql
   select status_code, content from net._http_response order by created desc limit 3;
   ```
   Tiene que aparecer `200` y `"ok":true`. Si aparece `401`, el secreto no coincide con el de Vercel.

**d) Conectar cada propiedad.** Hacelo en la app de producción (después de mergear), no en la vista previa: los links de la vista previa no los puede leer Airbnb. En la app, pantalla **Airbnb y Booking**:
   1. Pegá el link de exportación de Airbnb (Airbnb → Calendario → elegir el alojamiento → Disponibilidad → *Conectar calendarios* → *Exportar calendario*) y tocá Guardar. La app lo lee en el momento.
   2. Lo mismo con Booking (Extranet → Tarifas y disponibilidad → *Sincronizar calendarios* → *Exportar calendario*).
   3. Copiá el link de la app que dice "para Airbnb" y pegalo en Airbnb en *Importar calendario*. Copiá el que dice "para Booking" y pegalo en Booking en *Importar calendario*.

   **No conectes Airbnb y Booking directamente entre ellos**: la app ya le pasa a cada uno las reservas del otro y las manuales. Si ya estaban conectados, se puede dejar, pero es mejor que pase todo por la app.

#### Cómo funciona

- Cada hora (o al tocar **Sincronizar ahora**) la app lee los calendarios. Las reservas de Airbnb se ven en rosa y las de Booking en azul; las manuales, con el color de la propiedad.
- Airbnb y Booking no mandan el nombre del huésped: aparece "Airbnb HM…" (código de la reserva) o "Booking". Se puede abrir la reserva y completar nombre, teléfono, precio y notas; la sincronización no los pisa.
- Si una reserva se cancela en la plataforma, desaparece del calendario en la siguiente sincronización.
- Si una reserva importada se superpone con otra, **no se pierde**: aparece rayada en rojo con ⚠ y un aviso arriba del calendario. Hay que resolverlo en la plataforma.
- Los días que la plataforma bloquea porque ya están ocupados por una reserva nuestra se ignoran (son el "eco" de nuestro propio calendario).
- Airbnb y Booking releen el calendario de la app cuando ellas quieren (entre 30 minutos y unas horas). En ese rato puede entrar una reserva doble: por eso existe el aviso de conflicto.

## Correrla en tu compu (opcional)

Requiere Node.js 20 o más nuevo.

```bash
git clone https://github.com/ralphjacoby1-web/Reservation_calendar
cd Reservation_calendar
cp .env.example .env.local   # y completar los valores
npm install
npm run dev                  # abre en http://localhost:3000
```

Otros comandos: `npm test` (pruebas), `npm run lint`, `npm run typecheck`, `npm run build`.

## Cómo se trabaja

El código lo escribe Claude Code en ramas `claude/...` y cada fase llega como un Pull Request. Ralph lo revisa, lo prueba en la vista previa de Vercel y lo mergea a `main`.
