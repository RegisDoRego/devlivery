"use client";

import style from "./accountHeader.module.css";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import ToggleButton from "../ToggleButton/toggleButton";
import { useRouter } from "next/navigation";

export default function account() {
  const pathname = usePathname();
  const isDeveloper = pathname.startsWith("/dashboard/developer");
  const [isAvailable, setIsAvailable] = useState(false);
  const [isLogout, setIsLogout] = useState(false);
  const router = useRouter();

  const handleLogout = async () => {
    try {
      const response = await fetch("http://localhost:3001/auth/logout", {
        method: "POST",
        credentials: "include",
      });

      if (response.ok) {
        setIsLogout(true);
        setTimeout(() => {
          router.push("/");
        }, 2000);
      } else {
        console.error("Erreur lors de la déconnexion");
      }
    } catch (error) {
      console.error("Erreur réseau :", error);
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
            <Link href="/profile" aria-current="page">
              Mon profil
            </Link>
          </li>
        </ul>

        <section className={style.toggleButton} aria-label="Boutons de statuts">
          <p className={style.awaiting}>
            En attente <span className={style.badge}>1</span>
          </p>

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

          <ToggleButton
            className={style.availability}
            offLabel="Indisponible"
            onLabel="Disponible"
            isOn={isAvailable}
            onToggle={() => setIsAvailable(!isAvailable)}
          />

          <button className={style.buttonLogout} onClick={handleLogout}>
            Déconnexion
          </button>
          {isLogout && (
            <p className={style.logoutMessage}>Vous avez été déconnecté.</p>
          )}
        </section>
      </nav>

      {!isAvailable && (
        <p className={style.warningText}>
          ⚠️ Vous etes INDISPONIBLE. Les clients ne voient pas votre fiche, ne
          peuvent pas vous envoyer de demande et vous ne pouvez pas vous
          positionner sur une commande.
        </p>
      )}
    </header>
  );
}
