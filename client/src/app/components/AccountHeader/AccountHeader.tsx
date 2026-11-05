"use client";

import style from "./accountHeader.module.css";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import ToggleButton from "../ToggleButton/toggleButton";
import type { AuthenticatedUser } from "@/types/types";

export default function Account() {
  const pathname = usePathname();
  const [isAvailable, setIsAvailable] = useState(false);
  const [user, setUser] = useState<AuthenticatedUser | null>(null);
  // Le mode actuellement sélectionné
  const isDeveloper = pathname.startsWith("/dashboard/developer");
  // Le compte possède-t-il un profil développeur ?
  const hasDeveloperProfile = user?.hasDeveloperProfile ?? false;

  useEffect(() => {
    //On récupère l'adresse du backend depuis ton fichier .env
    const apiUrl = `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"}/api`;

    //On demande au backend les informations de l'utilisateur connecté
    fetch(`${apiUrl}/auth/me`, {
      credentials: "include",
    })
      .then((res) => {
        //res.ok vérifie si le statut HTTP
        if (!res.ok) throw new Error("Utilisateur non authentifié");
        return res.json();
      })
      ////setUser(data) met à jour notre state user
      .then((data: AuthenticatedUser) => setUser(data))
      .catch((error) => {
        console.error("Erreur récupération utilisateur :", error);
        setUser(null);
      });
  }, []);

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
            <Link href="/profile" aria-current="page">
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
                  onToggle={() => setIsAvailable(!isAvailable)}
                />
              )}

              <Link href="/" className={style.buttonLogout}>
                Déconnexion
              </Link>
            </>
          )}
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
