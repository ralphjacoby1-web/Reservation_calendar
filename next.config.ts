import type { NextConfig } from "next";

// Todas las páginas dependen del usuario logueado, así que se renderizan en cada
// pedido. No usamos Cache Components para mantener la app simple.
const nextConfig: NextConfig = {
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
