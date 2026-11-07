import { Suspense } from "react";
import { Inter } from "next/font/google";
import Header from "./components/Header/Header";
import Footer from "./components/Footer/Footer";
import Notifications from "./components/Notifications/Notifications";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
});

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr">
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
