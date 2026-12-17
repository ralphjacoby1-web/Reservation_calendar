import type { NextConfig } from "next";

// Encabezados de seguridad para todas las respuestas: que nadie pueda meter la app
// dentro de otra página (para engañar clics), que el navegador no adivine tipos de
// archivo, que siempre se use https y que no se pidan cámara, micrófono, etc.
const securityHeaders = [
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Strict-Transport-Security", value: "max-age=63072000" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
];

// Todas las páginas dependen del usuario logueado, así que se renderizan en cada
// pedido. No usamos Cache Components para mantener la app simple.
const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  // El login vive en packages/login (paquete "ralph-login") y se publica en TypeScript.
  transpilePackages: ["ralph-login"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
