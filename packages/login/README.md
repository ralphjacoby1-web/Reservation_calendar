# ralph-login

La pantalla de login del calendario de reservas, lista para usar en cualquier proyecto
Next.js (o React 19): formulario oscuro a la izquierda, logo arriba y una imagen a la derecha.
Todo se cambia con opciones: logo, textos, imagen, colores y cómo se hace el login.

No necesita Tailwind ni Supabase (trae una ayudita opcional para Supabase).

## Instalar en otro proyecto

```bash
npm install github:ralphjacoby1-web/Reservation_calendar#paquete-login
```

Eso instala la última versión. Para quedarte fijo en una versión (recomendado):

```bash
npm install github:ralphjacoby1-web/Reservation_calendar#login-v1.0.0
```

Después, en `next.config.ts` agregá esta línea (el paquete viene en TypeScript):

```ts
const nextConfig = {
  transpilePackages: ["ralph-login"],
};
```

## Usarlo

`app/login/page.tsx`:

```tsx
import { LoginScreen, RMonogram } from "ralph-login";
import arte from "ralph-login/login-art.png"; // o tu propia imagen
import "ralph-login/styles.css";
import { login } from "./actions";

export default function LoginPage() {
  return (
    <LoginScreen
      action={login}
      logo={<RMonogram title="Mi app" />}   // o <img src="/logo.svg" alt="" />
      title="¡Hola de nuevo!"
      subtitle="Lo que hace tu app, en una línea."
      image={arte}                          // o "/mi-imagen.png", o null para sacarla
      footer={["Mi app", "Algo más"]}
    />
  );
}
```

`app/login/actions.ts` (con Supabase):

```ts
"use server";

import { redirect } from "next/navigation";
import { signInWithSupabase } from "ralph-login/supabase";
import type { LoginState } from "ralph-login";
import { createClient } from "@/lib/supabase/server";

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const result = await signInWithSupabase(await createClient(), formData);
  if (result) return result; // muestra el error en la pantalla
  redirect("/inicio");
}
```

Sin Supabase, `action` es cualquier función que reciba el formulario (`email` y `password`)
y devuelva `null` si entró bien o `{ error: "mensaje" }` si no.

## Opciones

| Opción | Qué hace |
| --- | --- |
| `action` | La función que hace el login (obligatoria). |
| `logo` | Lo que va arriba. Toma el color `theme.logo`. |
| `title`, `subtitle` | Textos de arriba. |
| `image` | Imagen del panel derecho (solo en pantallas grandes). `null` la saca. |
| `imageRendering` | `"pixelated"` (por defecto, para imágenes tipo pixel) o `"auto"` para fotos. |
| `footer` | Lista de textitos del pie. |
| `belowForm` | Algo debajo del botón, por ejemplo un link "¿Olvidaste tu contraseña?". |
| `labels` | Textos del formulario: `emailPlaceholder`, `passwordPlaceholder`, `submit`, `submitting`… |
| `theme` | Colores: `background`, `foreground`, `muted`, `subtle`, `logo`, `border`, `inputBackground`, `inputBorder`, `inputFocusBorder`, `buttonBackground`, `buttonHover`, `buttonText`, `error`. |

Ejemplo de tema claro:

```tsx
<LoginScreen
  action={login}
  theme={{
    background: "#ffffff", foreground: "#111111", muted: "#555555", subtle: "#888888",
    logo: "#111111", border: "#e5e5e5", inputBackground: "#fafafa", inputBorder: "#d4d4d4",
    inputFocusBorder: "#737373", buttonBackground: "#111111", buttonHover: "#333333",
    buttonText: "#ffffff",
  }}
/>
```

La letra es la del proyecto (el paquete usa `font-family: inherit`).

## Publicar una versión nueva

El código vive en `packages/login` del repo del calendario. Cada vez que se mergea un cambio
ahí a `main`, GitHub actualiza solo la rama `paquete-login`. Si además subís el número de
`version` en `packages/login/package.json`, crea el tag `login-vX.Y.Z` para fijar esa versión.
Los otros proyectos se actualizan con `npm install` (o cambiando el tag).
