import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const jetbrains = JetBrains_Mono({ variable: "--font-mono-jet", subsets: ["latin"] });

export const metadata: Metadata = {
  title: {
    default: "Clúster de Manufactura de Chihuahua",
    template: "%s · Clúster de Manufactura de Chihuahua",
  },
  description:
    "Red B2B de talleres de manufactura de Chihuahua: maquinado CNC, soldadura, automatización y acabados. Cotizaciones directas y licitaciones con control de confidencialidad.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-MX" className={`${inter.variable} ${jetbrains.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-steel-50 text-steel-900">{children}</body>
    </html>
  );
}
