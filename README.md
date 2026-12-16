# Reservation_calendar

Calendario de reservas que unifica Airbnb, Booking y reservas manuales en una sola vista, para varias propiedades y varios usuarios.

- **Stack**: Next.js + TypeScript, Supabase (Postgres + Auth), Vercel (plan gratuito).
- **Plan completo**: ver [PLAN.md](./PLAN.md) (fases, modelo de datos, criterios de aceptación).

## Estado

| Fase | Contenido | Estado |
|------|-----------|--------|
| 1 | Login, propiedades, calendario, reservas manuales | Lista para probar |
| 2 | Importar/exportar iCal (Airbnb, Booking) | Pendiente |
| 3 | Pagos y reportes | Pendiente |
| 4 | Diseño de interfaz | Pendiente |
| 5 | Recordatorios por WhatsApp | Pendiente |

## Puesta en marcha (una sola vez)

### 1. Supabase

1. Crear cuenta en [supabase.com](https://supabase.com) y un proyecto nuevo (región São Paulo).
2. **SQL Editor → New query**: pegar todo el contenido de [`supabase/migrations/0001_base.sql`](./supabase/migrations/0001_base.sql) y tocar **Run**. Se puede volver a correr sin problema. (`0002` solo hace falta en bases creadas con la versión anterior.)
3. **Authentication → Sign In / Providers**: desactivar *Allow new users to sign up* (los usuarios se crean desde la app).
4. **Authentication → Users → Add user → Create new user**: crear tu primer usuario con email y contraseña, tildando *Auto Confirm User*. Los demás se pueden crear después desde la pantalla *Usuarios* de la app.
5. **Project Settings → API Keys**: copiar la URL del proyecto, la *Publishable key* y la *Secret key*.

### 2. Vercel

1. Entrar a [vercel.com](https://vercel.com) con la cuenta de GitHub y tocar **Add New → Project**, elegir `Reservation_calendar`.
2. En **Environment Variables** cargar las variables de [`.env.example`](./.env.example):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `SUPABASE_SECRET_KEY`
3. **Deploy**. La app queda en `https://<nombre>.vercel.app`. Cada merge a `main` se publica solo y cada Pull Request genera un link de prueba.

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
