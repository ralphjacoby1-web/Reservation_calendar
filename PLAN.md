# Plan de implementación: Calendario de reservas

Estado: **aprobado**. Fases 1 y 2 hechas; Fase 3 (reportes) en curso. Cada fase llega como un Pull Request separado para revisar.

---

## 1. Objetivo

Una aplicación web simple para que la mamá de Ralph y el personal de la inmobiliaria vean en **un solo calendario** todas las reservas de todas las propiedades, vengan de Airbnb, de Booking o sean manuales (directas, por WhatsApp o por la inmobiliaria).

Principios:

- **Simple y funcional** antes que lindo. El diseño visual lo define Ralph en la Fase 4.
- **Gratis**: sin dominio propio, todo en planes gratuitos.
- **Escritorio primero** (que en el celular se pueda mirar, pero se optimiza para la compu).
- **Todo en castellano (Argentina)**: textos, fechas `dd/mm/aaaa`, semana que empieza el lunes, zona horaria `America/Argentina/Buenos_Aires`.

## 2. Requisitos

| # | Requisito | Fase |
|---|-----------|------|
| R1 | 2 propiedades hoy, poder agregar más sin tocar código | 1 |
| R2 | Un único calendario con todas las propiedades | 1 |
| R3 | Reservas manuales: huésped, teléfono, cantidad de personas, precio, seña, saldo, origen (directa / WhatsApp / inmobiliaria), notas | 1 |
| R4 | Montos en ARS y USD | 1 |
| R5 | No permitir reservas superpuestas en la misma propiedad | 1 |
| R6 | Poder borrar reservas manuales | 1 |
| R7 | Usuarios: mamá + personal de la inmobiliaria, todos con los mismos permisos | 1 |
| R8 | Importar Airbnb y Booking por iCal (fechas + nombre corto alcanza), sincronizar cada ~1 hora | 2 |
| R9 | Exportar las reservas manuales como iCal por propiedad, para que Airbnb y Booking bloqueen esas fechas | 2 |
| R10 | Reportes: cantidad de reservas (por mes, propiedad y plataforma) y ocupación mensual | 3 |
| R11 | Diseño de interfaz provisto por Ralph | 4 |
| R12 | Recordatorios por WhatsApp para la mamá | 5 |

## 3. Arquitectura y stack

```
            ┌───────────────────────────┐
 Navegador  │  Next.js (App Router, TS) │  ← Vercel (plan Hobby, gratis)
 (mamá,     │  - páginas del calendario │     URL: <algo>.vercel.app
 inmobil.)  │  - API /api/ical/...      │
            └─────────────┬─────────────┘
                          │ supabase-js
            ┌─────────────▼─────────────┐
            │ Supabase (plan Free)      │
            │  - Postgres (datos)       │
            │  - Auth (usuarios)        │
            │  - pg_cron + pg_net       │ ── cada hora llama a /api/cron/sync-ical
            └───────────────────────────┘
                          ▲
   Airbnb / Booking  ─────┘  (la app lee sus links iCal y publica los suyos)
```

- **Next.js + TypeScript**: frontend y API en un mismo proyecto.
- **Supabase**: base de datos Postgres + login de usuarios. Gratis hasta 500 MB, sobra.
- **Vercel Hobby**: hosting gratis, se despliega solo cada vez que se mergea a `main`.
- **Calendario**: componentes propios, sin librerías de calendario: una grilla "propiedades × días" (lo más claro para alquileres) y una vista mensual con un color por propiedad. Así el diseño de la Fase 4 se aplica sin pelear con estilos ajenos.
- **Validación**: `zod` para formularios. **Fechas**: `date-fns` con locale `es`.

### Por qué el cron va en Supabase y no en Vercel

El plan Hobby de Vercel solo permite cron jobs **una vez por día**, y nosotros necesitamos cada hora. Opciones:

1. **Recomendado: `pg_cron` + `pg_net` en Supabase** (gratis, incluido). Cada hora la base de datos hace un pedido HTTP a `/api/cron/sync-ical` con un secreto. Ventaja extra: mantiene activo el proyecto de Supabase, que en el plan Free **se pausa tras 7 días sin actividad**.
2. Alternativa: **GitHub Actions** con `schedule: '0 * * * *'` que haga `curl` al mismo endpoint. Gratis (repo privado: 2.000 min/mes, alcanza).

Cualquiera de las dos llama al mismo endpoint, así que se puede cambiar sin tocar la app.

## 4. Modelo de datos

> **Ojo:** el SQL de esta sección es un resumen para leer. El script para correr en Supabase es [`supabase/migrations/0001_base.sql`](./supabase/migrations/0001_base.sql), que además trae los permisos (RLS).

Fechas de reservas como `date` (día de llegada y día de salida; la salida **no** cuenta como noche ocupada, igual que Airbnb/Booking). Montos como `numeric(12,2)`.

```sql
-- Propiedades
create table properties (
  id           uuid primary key default gen_random_uuid(),
  name         text not null,              -- "Depto Centro"
  color        text not null default '#3b82f6',
  address      text,
  active       boolean not null default true,
  export_token text not null unique default encode(gen_random_bytes(16),'hex'), -- para la URL iCal pública
  created_at   timestamptz not null default now()
);

-- Fuentes iCal externas (una por propiedad y plataforma)
create table ical_sources (
  id            uuid primary key default gen_random_uuid(),
  property_id   uuid not null references properties(id) on delete cascade,
  platform      text not null check (platform in ('airbnb','booking','otro')),
  url           text not null,
  last_synced_at timestamptz,
  last_error    text,
  unique (property_id, platform)
);

-- Reservas (manuales e importadas en la misma tabla)
create extension if not exists btree_gist;

create table bookings (
  id            uuid primary key default gen_random_uuid(),
  property_id   uuid not null references properties(id) on delete cascade,
  check_in      date not null,
  check_out     date not null,
  source        text not null check (source in ('manual','airbnb','booking','otro')),
  origin        text check (origin in ('directa','whatsapp','inmobiliaria')), -- solo manuales
  guest_name    text not null,
  guest_phone   text,
  guests_count  int check (guests_count > 0),
  currency      text check (currency in ('ARS','USD')),
  total_price   numeric(12,2),
  deposit       numeric(12,2) default 0,      -- seña
  -- saldo = total_price - deposit
  notes         text,
  external_uid  text,                          -- UID del evento iCal (importadas)
  status        text not null default 'confirmada' check (status in ('confirmada','cancelada')),
  created_by    uuid references auth.users(id),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  check (check_out > check_in),
  unique (property_id, source, external_uid),
  -- Bloquea superposiciones en la misma propiedad (solo reservas confirmadas)
  exclude using gist (
    property_id with =,
    daterange(check_in, check_out, '[)') with &&
  ) where (status = 'confirmada')
);

-- Pagos: existe en la base pero no se usa (la Fase 3 quedó sin pagos)
create table payments (
  id          uuid primary key default gen_random_uuid(),
  booking_id  uuid not null references bookings(id) on delete cascade,
  paid_on     date not null default current_date,
  amount      numeric(12,2) not null check (amount > 0),
  currency    text not null check (currency in ('ARS','USD')),
  method      text,                -- efectivo, transferencia, etc.
  notes       text,
  created_at  timestamptz not null default now()
);

-- Usuarios: perfil mínimo sobre auth.users
create table profiles (
  id        uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone     text                     -- para WhatsApp (Fase 5)
);

-- Registro de sincronizaciones (para ver qué pasó)
create table sync_runs (
  id          bigserial primary key,
  source_id   uuid references ical_sources(id) on delete cascade,
  started_at  timestamptz not null default now(),
  ok          boolean,
  imported    int default 0,
  removed     int default 0,
  error       text
);
```

**Seguridad (Row Level Security)**: todas las tablas con RLS activado y una única política "cualquier usuario logueado puede leer y escribir". Como todos tienen los mismos permisos, no hace falta manejar roles. El registro de cuentas nuevas queda **desactivado**: los usuarios se invitan desde el panel de Supabase (o desde una pantalla "Usuarios" en la app).

**Superposición entre plataformas**: la restricción `exclude` también aplica a reservas importadas. Si llega desde Airbnb una reserva que choca con una manual (porque la plataforma todavía no había leído nuestro iCal), **no se descarta**: se guarda marcada como conflicto y se muestra en rojo con un aviso, porque es un problema real que la mamá tiene que resolver. Técnicamente: la importación intenta insertar; si choca, la guarda con `status = 'conflicto'` (estado excluido de la restricción) y la lista en un panel de "Conflictos". *(El estado `'conflicto'` ya existe desde la Fase 1.)*

## 5. Fases

Cada fase = un PR. Ralph lo revisa, lo prueba en la URL de vista previa que genera Vercel, y lo mergea.

### Fase 1: Base (login, propiedades, calendario, reservas manuales)

Qué se hace:
- Proyecto Next.js + TS, conexión a Supabase, migraciones SQL en `supabase/migrations/`.
- Login con email + contraseña (o link mágico por email). Pantalla "Usuarios" para invitar gente.
- ABM de propiedades (nombre, color, dirección, activa).
- **Calendario**:
  - Vista **grilla**: filas = propiedades, columnas = días del mes, barras de reserva con el nombre del huésped.
  - Vista **mensual** clásica con un color por propiedad.
  - Navegar mes anterior / siguiente / hoy. Filtro por propiedad.
- Alta / edición / borrado de reservas manuales con todos los campos de R3, moneda ARS o USD, saldo calculado (`precio − seña`).
- Click en un día libre de la grilla → abre "Nueva reserva" con propiedad y fecha ya cargadas.
- Si las fechas se superponen, mensaje claro: *"Ya hay una reserva en Depto Centro del 10/01 al 14/01 (María)"*.
- Interfaz sencilla con estilos neutros (Tailwind), fácil de reemplazar en la Fase 4.

Criterios de aceptación:
- [ ] Sin login no se ve nada; con login se ve el calendario.
- [ ] Se pueden crear las 2 propiedades y luego agregar una tercera sin tocar código.
- [ ] Se crea una reserva manual con todos los campos y aparece en ambas vistas.
- [ ] Intentar crear una reserva superpuesta en la misma propiedad da error y no se guarda; en otra propiedad, sí se puede.
- [ ] Check-out el mismo día que el check-in de otra reserva **sí** se permite.
- [ ] Una reserva manual se puede editar y borrar (con confirmación).
- [ ] Fechas en formato argentino, textos en castellano.
- [ ] Desplegado en Vercel y usable por la mamá y la inmobiliaria.

### Fase 2: Sincronización iCal (importar y exportar)

Qué se hace:
- En cada propiedad: campos para pegar el link iCal de Airbnb y el de Booking.
- Endpoint `POST /api/cron/sync-ical` (protegido con `CRON_SECRET`) que para cada fuente:
  1. Descarga el `.ics`, lo parsea (`node-ical`).
  2. Inserta/actualiza eventos por `external_uid`.
  3. Marca como canceladas las reservas de esa fuente que ya no aparecen en el archivo (y que son futuras).
  4. Guarda resultado en `sync_runs` y `last_synced_at` / `last_error`.
- Cron cada hora (Supabase `pg_cron` + `pg_net`; alternativa GitHub Actions).
- Botón **"Sincronizar ahora"** en la app.
- Nombre corto: Airbnb manda "Reserved" + código y Booking manda "CLOSED - Not available"; se muestra "Airbnb" / "Booking" y, si viene, el código. Se puede editar el nombre a mano (ej. poner el nombre real del huésped) y la sincronización no lo pisa.
- **Exportar** (cambiado al implementar): dos links por propiedad, `GET /api/ical/<export_token>/airbnb.ics` y `/booking.ics`. Cada uno lleva las reservas manuales **y las de la otra plataforma**, pero nunca las de la misma plataforma (eso sería un eco). Así no hace falta conectar Airbnb y Booking entre sí. Para frenar el eco de vuelta, la importación ignora los bloqueos de Airbnb que se pisan con otra reserva y los eventos con exactamente las mismas fechas que una reserva de otro origen.
- Panel de **Conflictos** (ver sección 4).
- Las reservas importadas no se pueden borrar (se borran solas si se cancelan en la plataforma), pero sí se les pueden agregar notas, teléfono, precio, etc.

Criterios de aceptación:
- [ ] Al pegar los links de Airbnb y Booking, en menos de 1 hora (o al tocar "Sincronizar ahora") aparecen sus reservas con el color/etiqueta de la plataforma.
- [ ] Si una reserva se cancela en Airbnb, desaparece del calendario en la siguiente sincronización.
- [ ] El link de exportación abierto en el navegador descarga un `.ics` válido con las reservas manuales.
- [ ] Una reserva manual nueva aparece bloqueada en Airbnb y Booking después de que esas plataformas relean el calendario (ellas tardan entre 30 min y unas horas; no lo controlamos).
- [ ] Si un link falla, se ve el error y la fecha de la última sincronización buena.
- [ ] Las superposiciones entre plataformas aparecen como conflicto.

### Fase 3: Reportes

> **Cambio de alcance (pedido por Ralph, 16/12/2026):** no hacen falta pagos ni ingresos. El reporte solo muestra **cantidad de reservas** y **ocupación**. Los campos de precio y seña de la reserva quedan como están (se pueden seguir cargando), pero no se usan en reportes. La tabla `payments` ya existe en la base pero no se usa (no hace falta borrarla).

Qué se hace:
- Pantalla **Reportes** (`/reportes`), con selector de año.
- **Cantidad de reservas por mes**: columnas por propiedad y por plataforma (Manual, Airbnb, Booking; "Otro" solo si hay), más total del mes y total del año. Cada reserva cuenta en el mes en que llega el huésped.
- **Ocupación por propiedad y mes**: noches ocupadas / noches del mes, en % (y el número de noches). Más el total del año.
- No se cuentan las reservas canceladas. Las que están en conflicto sí cuentan como reserva, pero en ocupación una noche se cuenta una sola vez aunque haya dos reservas pisadas.
- Las propiedades inactivas aparecen solo si tienen reservas ese año.
- No requiere cambios en la base de datos.

Criterios de aceptación:
- [ ] La cantidad de reservas de un mes coincide con las que se ven en el calendario (por fecha de llegada).
- [ ] La ocupación de un mes coincide con un cálculo a mano (incluye reservas que empiezan en un mes y terminan en el siguiente, contando solo las noches de cada mes).
- [ ] Las reservas canceladas no aparecen.

### Fase 4: Diseño de Ralph

Qué se hace:
- Ralph pasa el diseño (Figma, capturas, dibujo o descripción).
- Se aplica sobre los componentes existentes. Desde la Fase 1 la interfaz está separada en componentes chicos (`components/calendar/*`, `components/booking-form/*`, `components/ui/*`) y los colores/tipografías salen de un solo archivo de tema, así que cambiar el diseño no toca la lógica.

Criterios de aceptación:
- [ ] Las pantallas se ven como el diseño de Ralph.
- [ ] Todo lo de las fases 1 a 3 sigue funcionando igual.

### Fase 5: Recordatorios por WhatsApp

Qué se hace (a confirmar opción con Ralph antes de empezar):
- Mensajes a la mamá, por ejemplo: cada mañana *"Hoy entra Juan en Depto Centro. Mañana sale María de Casa Playa."*, y aviso cuando entra una reserva nueva desde Airbnb/Booking.
- Disparado por el mismo cron (una vez por día a las 8:00 de Argentina para el resumen).

Opciones:

| Opción | Costo | Ventajas | Desventajas |
|--------|-------|----------|-------------|
| **CallMeBot** | Gratis | Se configura en 5 minutos: la mamá manda un mensaje a un número y recibe una API key | No es oficial, solo manda mensajes al propio número que se registró, puede tener cortes |
| **Meta WhatsApp Cloud API** | Gratis hasta cierto volumen; algunos mensajes iniciados por la empresa se cobran | Oficial y confiable | Hay que crear cuenta de Meta Business, verificar un número y aprobar plantillas de mensaje; más trámite |
| **Email** (alternativa) | Gratis | Trivial | No es WhatsApp |

Recomendación: empezar con **CallMeBot** (es para avisarle a una sola persona) y pasar a Meta si falla seguido.

Criterios de aceptación:
- [ ] La mamá recibe el resumen diario en su WhatsApp.
- [ ] Recibe aviso cuando entra una reserva nueva importada.
- [ ] Si el envío falla, queda registrado y no rompe nada más.

## 6. Lo que tiene que configurar Ralph

Todo gratis. Se hace una sola vez, antes o durante la Fase 1 (yo te guío paso a paso cuando llegue el momento):

1. **Supabase** (supabase.com): crear cuenta y un proyecto (región São Paulo, la más cercana). Pasarme o cargar en Vercel:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (la "Publishable key", `sb_publishable_...`)
   - `SUPABASE_SECRET_KEY` (la "Secret key", `sb_secret_...`; secreta, solo para el servidor)
   - En *Authentication → Providers*: desactivar "Allow new users to sign up".
   - Correr las migraciones SQL (te dejo el comando o lo pegás en el SQL Editor).
2. **Vercel** (vercel.com): crear cuenta con GitHub, importar el repo `Reservation_calendar`, cargar las variables de entorno de arriba más:
   - `CRON_SECRET` (una contraseña larga cualquiera; la misma va en el cron de Supabase).
3. **Fase 2**: copiar los links iCal de exportación de Airbnb y Booking de cada propiedad, y pegar en cada plataforma el link de exportación que genera la app.
4. **Fase 5**: según la opción, registrar el número de la mamá en CallMeBot (`CALLMEBOT_PHONE`, `CALLMEBOT_APIKEY`) o crear la app en Meta (`WHATSAPP_TOKEN`, `WHATSAPP_PHONE_ID`).
5. Invitar a los usuarios (mamá e inmobiliaria) por email.

Nunca subir claves al repo: van solo en Vercel y en un `.env.local` que está en `.gitignore`.

## 7. Estructura del repo (propuesta)

```
app/
  (auth)/login/
  calendario/          vista grilla y mensual
  reservas/[id]/       detalle / edición
  propiedades/
  reportes/            cantidad de reservas y ocupación (Fase 3)
  usuarios/
  api/
    cron/sync-ical/    (Fase 2)
    ical/[token]/      (Fase 2)
components/
  calendar/  booking-form/  ui/
lib/
  supabase/  ical/  dates.ts  money.ts
supabase/
  migrations/
tests/                 tests de superposición, ocupación, parseo iCal
```

## 8. Riesgos y decisiones abiertas

- **Demora de las plataformas**: Airbnb y Booking leen calendarios externos cada 30 min a varias horas. Puede haber una ventana de doble reserva; el panel de conflictos lo hace visible. No hay forma gratuita de evitarlo del todo (lo resolvería un channel manager pago).
- **iCal trae poca información**: sin nombre real, teléfono ni precio. Se pueden completar a mano.
- **Pausa de Supabase Free** tras 7 días sin uso: el cron horario la evita.
- **Para decidir con Ralph**: ¿login con contraseña o link mágico por email? (propuesta: contraseña, más simple para la mamá). ¿Hace falta horario de check-in/check-out o alcanza con el día? (propuesta: solo el día).
