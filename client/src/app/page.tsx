"use client";
import style from "./home.module.css";
import Hero from "./components/Hero/Hero";
import Link from "next/link";
import DevProfile from "./components/DevProfile/DevProfile";
import { useEffect, useState } from "react";
import { Devs } from "@/types/types";
import { getAllAvailable } from "@/app/lib/api";

export default function Home() {
  const [devs, setDevs] = useState<Devs[]>([]);

  useEffect(() => {
    async function loadDevs() {
      const response = await getAllAvailable(4);
      setDevs(response);
    }
    loadDevs();
  }, []);

  return (
    <div className={style.page}>
      <Hero />
      <section className={style.main}>
        <section className={style.fonctioning}>
          <h2 className={style.title} id="steps">
            Comment ça marche
          </h2>

          <ol className={style.tracking}>
            <li>
              <span className={style.tracker}>1</span>
              <span className={style.emdash}></span>À la recherche d'un
              développeur
            </li>
            <li>
              <span className={style.tracker}>2</span>
              <span className={style.emdash}></span>En cours
            </li>
            <li>
              <span className={style.tracker}>3</span>
              <span className={style.emdash}></span>Terminée, à valider
            </li>
            <li>
              <span className={style.tracker}>4</span>Clôturée
            </li>
          </ol>

          <div className={style.cards}>
            <div className={style.directCard}>
              <p className={style.subtitle}>Demande directe</p>
              <p className={style.cardDescription}>
                Vous choisissez un développeur
              </p>
              <p className={style.step}>
                <span className={style.stepIcon}>1</span> Choisissez un
                développeur disponible: vous voyez son tarif.
              </p>
              <p className={style.step}>
                <span className={style.stepIcon}>2</span> Il accepte ou refuse
                votre demande. S'il accepte, la commande démarre.
              </p>
              <p className={style.step}>
                <span className={style.stepIcon}>3</span>Vous échangez par
                messages, puis vous validez le travail pour clôturer la
                commande.
              </p>
            </div>

            <div className={style.openCard}>
              <p className={style.subtitle}>Commande ouverte</p>
              <p className={style.cardDescription}>
                Les développeurs se proposent
              </p>
              <p className={style.step}>
                <span className={style.stepIcon}>1</span> Décrivez votre
                problème et publiez-le.
              </p>
              <p className={style.step}>
                <span className={style.stepIcon}>2</span> Les développeurs
                disponibles se proposent, chacun avec son tarif; vous
                choisissez.
              </p>
              <p className={style.step}>
                <span className={style.stepIcon}>3</span> Vous échangez par
                messages, puis vous validez le travail pour clôturer la
                commande.
              </p>
            </div>
          </div>
        </section>
      </section>
      <div className={style.devdispo}>
        <h2 className={style.title} id="sample">
          Développeurs disponibles
        </h2>
        <div className={style.devDispo}>
          <Link className={style.seeMore} href="/developers">
            Voir plus
          </Link>
          <ul className={style.devList}>
            {devs.map((dev) => (
              <li key={dev.id}>
                <DevProfile dev={dev} />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
