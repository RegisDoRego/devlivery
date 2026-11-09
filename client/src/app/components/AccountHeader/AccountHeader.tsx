"use client";

import style from "./accountHeader.module.css";
import Image from "next/image";
import Link from "next/link";
import { API_URL } from "@/app/lib/api";
import { usePathname, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import ToggleButton from "../ToggleButton/toggleButton";
import type { AuthenticatedUser } from "@/types/types";

export default function Account() {
  const router = useRouter();
  const pathname = usePathname();
  const [isAvailable, setIsAvailable] = useState(false);
  const [isLoadingAvailability, setIsLoadingAvailability] = useState(true);
  const [user, setUser] = useState<AuthenticatedUser | null>(null);
  // Le mode actuellement sélectionné
  const isDeveloper = pathname.startsWith("/dashboard/developer");
  // Le compte possède-t-il un profil développeur ?
  const hasDeveloperProfile = user?.hasDeveloperProfile ?? false;

  useEffect(() => {
    //On demande au backend les informations de l'utilisateur connecté
    fetch(`${API_URL}/auth/me`, {
      credentials: "include",
    })
      .then((res) => {
        //res.ok vérifie si le statut HTTP
        if (!res.ok) throw new Error("Utilisateur non authentifié");
        return res.json();
      })
      ////setUser(data) met à jour notre state user
      .then((data: AuthenticatedUser) => {
        console.log("Données reçues depuis /auth/me :", data);
        setUser(data);
        setIsAvailable(data.availability === "available");
        setIsLoadingAvailability(false);
      })
      .catch((error) => {
        console.error("Erreur récupération utilisateur :", error);
        setUser(null);
        setIsLoadingAvailability(false);
      });
  }, []);

  const handleLogout = async () => {
    try {
      const response = await fetch(`${API_URL}/auth/logout`, {
        method: "POST",
        credentials: "include",
      });

      if (response.ok) {
        setUser(null);
        setIsAvailable(false);
        router.replace("/?logout=true");
      }
    } catch (error) {
      console.error("Erreur lors de la déconnexion :", error);
    }
  };

  const handleToggleAvailability = async () => {
    // Si le développeur est disponible, on demande à passer indisponible.
    // S'il est indisponible, on demande à passer disponible.
    const newAvailability = isAvailable ? "unavailable" : "available";
    try {
      const response = await fetch(`${API_URL}/developers/me/availability`, {
        method: "PATCH",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          availability: newAvailability,
        }),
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

        <ul className={style.account}>
          <li>
            <Link href="/dashboard/client">Tableau de bord</Link>
          </li>
          <li>
            <Link href="/TODO">Commandes</Link>
          </li>
          <li>
            <Link href="/TODO">Historique</Link>
          </li>
          <li>
            <Link href="/dashboard/profile" aria-current="page">
              Mon profil
            </Link>
          </li>
        </ul>

        <section className={style.toggleButton} aria-label="Boutons de statuts">
          {hasDeveloperProfile && (
            <>
              {isDeveloper && (
                <p className={style.awaiting}>
                  En attente <span className={style.badge}>1</span>
                </p>
              )}

              <div className={style.switchStatus}>
                <Link
                  className={
                    isDeveloper
                      ? style.modeLink
                      : `${style.modeLink} ${style.modeActive}`
                  }
                  href="/dashboard/client"
                >
                  Client
                </Link>

                <Link
                  className={
                    isDeveloper
                      ? `${style.modeLink} ${style.modeActive}`
                      : style.modeLink
                  }
                  href="/dashboard/developer"
                >
                  Développeur
                </Link>
              </div>
              {isDeveloper && (
                <ToggleButton
                  className={style.availability}
                  offLabel="Indisponible"
                  onLabel="Disponible"
                  isOn={isAvailable}
                  onToggle={handleToggleAvailability}
                />
              )}
            </>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className={style.buttonLogout}
          >
            Déconnexion
          </button>
        </section>
      </nav>

      {hasDeveloperProfile && isDeveloper && !isAvailable && (
        <p className={style.warningText}>
          ⚠️ Vous etes INDISPONIBLE. Les clients ne voient pas votre fiche, ne
          peuvent pas vous envoyer de demande et vous ne pouvez pas vous
          positionner sur une commande.
        </p>
      )}
    </header>
  );
}
