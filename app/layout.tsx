import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const sans = Inter({ variable: "--font-app-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Calendario de reservas",
  description: "Reservas de Airbnb, Booking y manuales en un solo calendario",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-AR" className={`${sans.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">{children}</body>
    </html>
  );
}
