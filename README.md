# Reservation_calendar

Calendario de reservas que unifica Airbnb, Booking y reservas manuales en una sola vista, para varias propiedades y varios usuarios.

- **Stack**: Next.js + TypeScript, Supabase (Postgres + Auth), Vercel (plan gratuito).
- **Plan completo**: ver [PLAN.md](./PLAN.md) (fases, modelo de datos, criterios de aceptación y qué hay que configurar).

## Estado

Fase 0: plan en revisión. Todavía no hay código.

| Fase | Contenido | Estado |
|------|-----------|--------|
| 1 | Login, propiedades, calendario, reservas manuales | Pendiente |
| 2 | Importar/exportar iCal (Airbnb, Booking) | Pendiente |
| 3 | Pagos y reportes | Pendiente |
| 4 | Diseño de interfaz | Pendiente |
| 5 | Recordatorios por WhatsApp | Pendiente |

## Cómo se trabaja

El código lo escribe Claude Code en ramas `claude/...` y cada fase llega como un Pull Request. Ralph lo revisa, lo prueba en la vista previa de Vercel y lo mergea a `main`, que se despliega solo.
