import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'TalentoJRZ · Bolsa de Trabajo & Foro Laboral de Ciudad Juárez',
  description:
    'Sistema integral de contratación para empresas en Ciudad Juárez con foro comunitario. Integración híbrida en la nube con Supabase (PostgreSQL) y MongoDB Atlas (NoSQL).',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className="min-h-screen bg-[#FAF8F5] text-[#1A221E] antialiased selection:bg-[#164232]/15 selection:text-[#164232]">
        {children}
      </body>
    </html>
  );
}
