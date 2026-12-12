import type { Metadata, Viewport } from "next";
import "./globals.css";

// Sin fuentes de Google: staff.planetmc.net usa la tipografía del sistema,
// que carga al instante y se ve nativa en cada dispositivo.

export const metadata: Metadata = {
  metadataBase: new URL("https://postulacion.planetmc.net"),
  title: "Postulaciones Staff — PlanetMC",
  description: "Sistema oficial de postulaciones de Staff de PlanetMC.",
  openGraph: {
    title: "Postulaciones Staff — PlanetMC",
    description: "Sistema oficial de postulaciones de Staff de PlanetMC.",
    images: ["/logo.png"],
  },
  twitter: {
    card: "summary",
    title: "Postulaciones Staff — PlanetMC",
    description: "Sistema oficial de postulaciones de Staff de PlanetMC.",
    images: ["/logo.png"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#070a12",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <div className="smoke-bg" aria-hidden="true" />
        <div className="relative z-10 flex min-h-full flex-1 flex-col">{children}</div>
      </body>
    </html>
  );
}
