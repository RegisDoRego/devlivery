"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import style from "./header.module.css";
import { socket } from "@/app/lib/socket";
import { API_URL } from "@/app/lib/api";
import ToggleButton from "../ToggleButton/toggleButton";
import type { AuthenticatedUser } from "@/types/types";
import NotificationBell from "../NotificationBell/NotificationBell";

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [user, setUser] = useState<AuthenticatedUser | null>(null);
  const [isAvailable, setIsAvailable] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [currentMode, setCurrentMode] = useState<"client" | "developer">(
    "client",
  );
  const logout = searchParams.get("logout");
  const isDeveloper = currentMode === "developer";
  const hasDeveloperProfile = user?.hasDeveloperProfile ?? false;

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (
        pathname.startsWith("/dashboard/developer") ||
        pathname.startsWith("/orders/open") ||
        pathname.startsWith("/dashboard/profile")
      ) {
        setCurrentMode("developer");
      } else if (pathname.startsWith("/dashboard/client")) {
        setCurrentMode("client");
      }
    });

    return () => cancelAnimationFrame(frame);
  }, [pathname]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setIsMenuOpen(false);
    });

    return () => cancelAnimationFrame(frame);
  }, [pathname]);

  useEffect(() => {
    let cancelled = false;

    function loadUser() {
      fetch(`${API_URL}/auth/me`, { credentials: "include" })
        .then((res) => {
          if (!res.ok) throw new Error("Utilisateur non authentifié");
          return res.json();
        })
        .then((data: AuthenticatedUser) => {
          if (cancelled) return;
          setUser(data);
          setIsAvailable(data.availability === "available");
        })
        .catch(() => {
          if (cancelled) return;
          setUser(null);
          setIsAvailable(false);
        });
    }
    socket.on("developer:updated", loadUser);
    socket.on("connect", loadUser);
    loadUser();

    return () => {
      cancelled = true;
      socket.off("developer:updated", loadUser);
      socket.off("connect", loadUser);
    };
  }, [pathname]);

  useEffect(() => {
    if (logout === "true") {
      const timer = setTimeout(() => router.replace("/"), 3000);
      return () => clearTimeout(timer);
    }
  }, [logout, router]);

  const handleModeSwitch = (mode: "client" | "developer") => {
    if (mode === "developer" && !hasDeveloperProfile) return;
    // Le changement de mode doit fonctionner sur toutes les pages.
    setCurrentMode(mode);

    // Sur l'accueil et les pages publiques, on change uniquement le mode.
    if (pathname === "/" || pathname.startsWith("/developers")) {
      setCurrentMode(mode);
      return;
    }

    // Sur le dashboard, on bascule vers le dashboard correspondant.
    if (pathname.startsWith("/dashboard")) {
      if (pathname.startsWith("/dashboard/profile")) {
        router.push("/dashboard/profile");
        return;
      }
      // Sur la page Mon compte, on change uniquement le mode.
      if (pathname.startsWith("/dashboard/account")) {
        setCurrentMode(mode);
        return;
      }

      router.push(
        mode === "developer" ? "/dashboard/developer" : "/dashboard/client",
      );
    }
  };

  const handleLogout = async () => {
    try {
      const response = await fetch(`${API_URL}/auth/logout`, {
        method: "POST",
        credentials: "include",
      });

      if (response.ok) {
        socket.disconnect();
        setUser(null);
        setIsMenuOpen(false);
        router.replace("/?logout=true");
      }
    } catch (error) {
      console.error("Erreur lors de la déconnexion :", error);
    }
  };

  const handleToggleAvailability = async () => {
    const newAvailability = isAvailable ? "unavailable" : "available";

    try {
      const response = await fetch(`${API_URL}/developers/me/availability`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ availability: newAvailability }),
      });

      if (!response.ok) {
        throw new Error("Impossible de modifier la disponibilité");
      }

      setIsAvailable(newAvailability === "available");
    } catch (error) {
      console.error("Erreur lors du changement de disponibilité :", error);
    }
  };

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

        {!isDeveloper && pathname !== "/login" && pathname !== "/register" && (
          <section className={style.info}>
            <Link href="/developers">Développeurs</Link>
          </section>
        )}

        {user ? (
          <>
            {hasDeveloperProfile && (
              <div className={style.switchStatus}>
                <button
                  type="button"
                  className={`${style.modeLink} ${!isDeveloper ? style.modeActive : ""}`}
                  aria-pressed={!isDeveloper}
                  onClick={() => handleModeSwitch("client")}
                >
                  Client
                </button>

                <button
                  type="button"
                  className={`${style.modeLink} ${isDeveloper ? style.modeActive : ""}`}
                  aria-pressed={isDeveloper}
                  onClick={() => handleModeSwitch("developer")}
                >
                  Développeur
                </button>
              </div>
            )}

            {hasDeveloperProfile && isDeveloper && (
              <ToggleButton
                className={style.availability}
                offLabel="Indisponible"
                onLabel="Disponible"
                isOn={isAvailable}
                onToggle={handleToggleAvailability}
              />
            )}

            <NotificationBell className={style.notifications} />

            <div className={style.menuContainer}>
              <button
                type="button"
                className={style.burger}
                aria-label={isMenuOpen ? "Fermer le menu" : "Ouvrir le menu"}
                aria-expanded={isMenuOpen}
                aria-controls="account-menu"
                onClick={() => setIsMenuOpen((open) => !open)}
              >
                <span />
                <span />
                <span />
              </button>

              {isMenuOpen && (
                <div className={style.menu} id="account-menu">
                  <Link
                    href={
                      isDeveloper && hasDeveloperProfile
                        ? "/dashboard/developer"
                        : "/dashboard/client"
                    }
                  >
                    Tableau de bord
                  </Link>

                  <Link href="/dashboard/account">Mon compte</Link>
                  {hasDeveloperProfile && isDeveloper && (
                    <Link href="/dashboard/profile">
                      Mon profil développeur
                    </Link>
                  )}

                  <Link
                    href={
                      isDeveloper && hasDeveloperProfile
                        ? "/orders/open"
                        : "/orders"
                    }
                  >
                    {isDeveloper && hasDeveloperProfile
                      ? "Voir les commandes"
                      : "Nouvelle commande"}
                  </Link>

                  <button type="button" onClick={handleLogout}>
                    Déconnexion
                  </button>
                </div>
              )}
            </div>
            <span className={style.userFirstname}>{user.firstname}</span>
          </>
        ) : (
          <>
            {pathname !== "/login" && pathname !== "/register" && (
              <section className={style.auth}>
                <Link href="/login" className={style.buttonLogin}>
                  Connexion
                </Link>

                <Link href="/register" className={style.buttonRegister}>
                  S'inscrire
                </Link>
              </section>
            )}
          </>
        )}
      </nav>

      {logout === "true" && (
        <p className={style.logoutMessage}>Vous avez été déconnecté.</p>
      )}

      {hasDeveloperProfile && isDeveloper && !isAvailable && (
        <p className={style.warningText}>
          ⚠️ Vous êtes indisponible. Les clients ne voient pas votre fiche et
          vous ne pouvez pas vous positionner sur une commande.
        </p>
      )}
    </header>
  );
}
