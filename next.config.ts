import type { NextConfig } from "next";

// Todas las páginas dependen del usuario logueado, así que se renderizan en cada
// pedido. No usamos Cache Components para mantener la app simple.
const nextConfig: NextConfig = {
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
