"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import style from "./header.module.css";

export default function Header() {
  const pathname = usePathname();
  const [user, setUser] = useState<{
    firstname: string;
    role: "client" | "developer";
  } | null>(null);
  const [isLogout, setIsLogout] = useState(false);
  const router = useRouter();
  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

  // Demande à l'API qui est connecté, à chaque changement de page
  useEffect(() => {
    fetch(apiUrl + "/auth/me", { credentials: "include" })
      .then((res) => (res.ok ? res.json() : null))
      .then(setUser)
      .catch(() => setUser(null));
  }, [pathname, apiUrl]);

  const handleLogout = async () => {
    try {
      const response = await fetch(apiUrl + "/auth/logout", {
        method: "POST",
        credentials: "include",
      });

      if (response.ok) {
        setUser(null);
        setIsLogout(true);

        setTimeout(() => {
          router.replace("/");
          setIsLogout(false);
        }, 2000);
      }
    } catch (error) {
      console.error("Erreur lors de la déconnexion :", error);
    }
  };

  if (
    pathname === "/account" ||
    pathname === "/profile" ||
    pathname === "/dashboard/client" ||
    pathname === "/dashboard/developer"
  )
    return null;

  return (
    <header className={style.header}>
      <nav className={style.nav} aria-label="Navigation principale">
        <Link href="/" className={style.logo} aria-label="Devlivery, accueil">
          <Image
            src="/logo-devlivery.png"
            alt="Devlivery"
            width={180}
            height={50}
          />
        </Link>

        <section className={style.info} aria-label="Informations générales">
          <Link href="/TODO">Comment ça marche</Link>
          <Link href="/developers">Développeurs</Link>
          {isLogout && (
            <p className={style.logoutMessage}>Vous avez été déconnecté.</p>
          )}
        </section>

        <section className={style.auth} aria-label="Authentification">
          {user ? (
            <>
              <span className={style.greeting}>Bonjour {user.firstname}</span>

              <Link
                href={
                  user.role === "developer"
                    ? "/dashboard/developer"
                    : "/dashboard/client"
                }
              >
                Mon espace
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                className={style.buttonLogin}
              >
                Déconnexion
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className={style.buttonLogin}>
                Connexion
              </Link>
              <Link href="/register" className={style.buttonRegister}>
                S'inscrire
              </Link>
            </>
          )}
        </section>
      </nav>
    </header>
  );
}
