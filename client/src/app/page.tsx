"use client";
import style from "./home.module.css";
import Hero from "./components/Hero/Hero";
import Link from "next/link";
import DevProfile from "./components/DevProfile/DevProfile";
import { useEffect, useState } from "react";
import { Devs } from "@/types/types";
import { getAllAvailable } from "@/app/lib/api";
import { getAuthenticatedUser } from "@/app/lib/auth";

export default function Home() {
  const [devs, setDevs] = useState<Devs[]>([]);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    async function loadDevs() {
      try {
        const response = await getAllAvailable(4);
        setDevs(response);
      } catch (error) {
        console.error("Erreur lors du chargement des développeurs :", error);
        setErrorMessage(
          "Impossible d'afficher les développeurs pour le moment.",
        );
      } finally {
        setIsLoading(false);
      }
    }
    loadDevs();
  }, []);

  // Un visiteur connecté garde le lien vers la fiche du développeur
  useEffect(() => {
    getAuthenticatedUser()
      .then(() => setIsLoggedIn(true))
      .catch(() => setIsLoggedIn(false));
  }, []);

  return (
    <div className={style.page}>
      <Hero />
      <div className={style.main}>
        {/* aria-labelledby donne à la section le nom de son titre (id:"steps")
        le lecteur d'ecran annonce "Région Comment ça marche" */}
        <section className={style.fonctioning} aria-labelledby="steps">
          <h2 className={style.title} id="steps">
            Comment ça marche
          </h2>

          <ol className={style.tracking}>
            <li>
              <span className={style.tracker} aria-hidden="true">
                1
              </span>
              <span className={style.emdash} aria-hidden="true"></span>À la
              recherche d&apos;un développeur
            </li>
            <li>
              <span className={style.tracker} aria-hidden="true">
                2
              </span>
              <span className={style.emdash} aria-hidden="true"></span>En cours
            </li>
            <li>
              <span className={style.tracker} aria-hidden="true">
                3
              </span>
              <span className={style.emdash} aria-hidden="true"></span>Terminée,
              à valider
            </li>
            <li>
              <span className={style.tracker} aria-hidden="true">
                4
              </span>
              Clôturée
            </li>
          </ol>

          <div className={style.cards}>
            <div className={style.directCard}>
              <h3 className={style.subtitle}>Demande directe</h3>
              <p className={style.cardDescription}>
                Vous choisissez un développeur
              </p>

              <ol className={style.steps}>
                <li className={style.step}>
                  <span className={style.stepIcon} aria-hidden="true">
                    1
                  </span>
                  Choisissez un développeur disponible : vous voyez son tarif.
                </li>

                <li className={style.step}>
                  <span className={style.stepIcon} aria-hidden="true">
                    2
                  </span>
                  Il accepte ou refuse votre demande. S&apos;il accepte, la
                  commande démarre.
                </li>

                <li className={style.step}>
                  <span className={style.stepIcon} aria-hidden="true">
                    3
                  </span>
                  Vous échangez par messages, puis vous validez le travail pour
                  clôturer la commande.
                </li>
              </ol>
            </div>

            <div className={style.openCard}>
              <h3 className={style.subtitle}>Commande ouverte</h3>
              <p className={style.cardDescription}>
                Les développeurs se proposent
              </p>

              <ol className={style.steps}>
                <li className={style.step}>
                  <span className={style.stepIcon} aria-hidden="true">
                    1
                  </span>{" "}
                  Décrivez votre problème et publiez-le.
                </li>

                <li className={style.step}>
                  <span className={style.stepIcon} aria-hidden="true">
                    2
                  </span>{" "}
                  Les développeurs disponibles se proposent, chacun avec son
                  tarif; vous choisissez.
                </li>

                <li className={style.step}>
                  <span className={style.stepIcon} aria-hidden="true">
                    3
                  </span>{" "}
                  Vous échangez par messages, puis vous validez le travail pour
                  clôturer la commande.
                </li>
              </ol>
            </div>
          </div>
        </section>
      </div>

      <section className={style.devdispo} aria-labelledby="sample">
        <h2 className={style.title} id="sample">
          Développeurs disponibles
        </h2>
        <div className={style.devDispo}>
          {/* pendant le chargement */}
          {isLoading && <p role="status">Chargement des développeurs…</p>}

          {/* chargement terminé, l'API ne répond pas */}
          {!isLoading && errorMessage && <p role="alert">{errorMessage}</p>}

          {/* chargement terminé, pas d'erreurs mais personne n'est disponible */}
          {!isLoading && !errorMessage && devs.length === 0 && (
            <p>Aucun développeur disponible pour le moment.</p>
          )}

          {/* chargement terminé, pas d'erreurs et les developpeurs s'affichent */}
          {!isLoading && !errorMessage && devs.length > 0 && (
            <ul className={style.devList}>
              {devs.map((dev) => (
                <li key={dev.id}>
                  <DevProfile dev={dev} requiresAccount={!isLoggedIn} />
                </li>
              ))}
            </ul>
          )}
          <Link className={style.seeMore} href="/developers">
            Voir tous les développeurs
          </Link>
        </div>
      </section>
    </div>
  );
}
