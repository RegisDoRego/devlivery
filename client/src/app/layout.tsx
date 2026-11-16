import type { Metadata } from "next";
import { Suspense } from "react";
import { Inter, JetBrains_Mono } from "next/font/google";
import Header from "./components/Header/Header";
import Footer from "./components/Footer/Footer";
import Notifications from "./components/Notifications/Notifications";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "DevLivery | Un développeur pour débloquer votre projet",
    template: "%s | DevLivery",
  },
  description:
    "Bloqué sur un bug ? DevLivery vous met en relation avec des développeurs disponibles. Choisissez un profil, échangez et suivez votre commande.",
};

// Charte graphique : Inter pour l'interface, JetBrains Mono pour le code et les données techniques
const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-inter",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["500", "700"],
  display: "swap",
  variable: "--font-jetbrains-mono",
});

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body>
        {/* usePathname() in Header is only known at request time on dynamic routes (/orders/[id]) */}
        <Suspense fallback={null}>
          <Header />
          <Notifications />
        </Suspense>
        <main>{children}</main>
        <Footer />
      </body>
    </html>
  );
}
