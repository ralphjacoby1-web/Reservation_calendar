import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Rutas que se pueden abrir sin login.
// /api/cron/ se protege con su propio secreto (CRON_SECRET).
const PUBLIC_PATHS = ["/login", "/api/ical/", "/api/cron/"];

// Acceso literal a cada variable para que Next.js las resuelva bien.
const requiredEnv = () => ({
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY,
});

function missingEnvResponse(missing: string[]) {
  const html = `<!doctype html><html lang="es"><meta charset="utf-8"><title>Falta configuración</title>
<body style="font-family:system-ui;max-width:640px;margin:4rem auto;padding:0 1rem;line-height:1.5">
<h1>Falta configurar la app</h1>
<p>No están cargadas estas variables de entorno en Vercel (o se cargaron después del último despliegue):</p>
<ul>${missing.map((m) => `<li><code>${m}</code></li>`).join("")}</ul>
<p>Cargalas en Vercel → Settings → Environment Variables, tildando <b>Production</b> y <b>Preview</b>, y después hacé <b>Redeploy</b>.</p>
</body></html>`;
  return new NextResponse(html, { status: 500, headers: { "content-type": "text/html; charset=utf-8" } });
}

export async function proxy(request: NextRequest) {
  const missing = Object.entries(requiredEnv())
    .filter(([, value]) => !value)
    .map(([name]) => name);
  if (missing.length) return missingEnvResponse(missing);

  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
          for (const [key, value] of Object.entries(headers ?? {})) {
            response.headers.set(key, value);
          }
        },
      },
    },
  );

  // Refresca la sesión si hace falta. No poner código entre createServerClient y esto.
  const { data } = await supabase.auth.getClaims();
  const loggedIn = Boolean(data?.claims);
  const path = request.nextUrl.pathname;
  const isPublic = PUBLIC_PATHS.some((p) => path.startsWith(p));

  if (!loggedIn && !isPublic) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }
  if (loggedIn && path === "/login") {
    const url = request.nextUrl.clone();
    url.pathname = "/calendario";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
