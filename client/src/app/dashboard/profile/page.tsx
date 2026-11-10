"use client";

import AccountHeader from "../../components/AccountHeader/AccountHeader";
import style from "../profile/profile.module.css";
import SpecialityToggle from "../../components/SpecialityToggle/specialityToggle";
import React, { useState, useEffect } from "react";
import { Devs } from "@/types/types";
import { getMyProfile, updateMyProfile } from "@/app/lib/api";

export default function ProfilePage() {
  const [profile, setProfile] = useState<Devs | null>(null);
  const [priceHour, setPriceHour] = useState("");
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);

  useEffect(() => {
    async function loadProfile() {
      try {
        const response = await getMyProfile();
        setProfile(response);
        setPriceHour(String(response.priceHour));
      } catch (error) {
        console.error("Erreur lors du chargement du profil:", error);
      }
    }
    loadProfile();
  }, []);

  if (!profile) {
    return <p>Chargement du profil…</p>;
  }

  async function handleSubmit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!profile) return;

    try {
      const updatedProfile = await updateMyProfile({
        priceHour: Number(priceHour),
        specialities: profile.specialities.map((item) => item.speciality),
        stacks: profile.stacks.map((item) => item.stack.id),
      });

      setProfile(updatedProfile);
      setIsError(false);
      setMessage("Votre profil a été mis à jour avec succès !");
    } catch (error) {
      console.error("Erreur lors de l'enregistrement du profil :", error);
      setIsError(true);
      setMessage("Impossible de mettre à jour votre profil, réessayez ...");
    }
  }

  return (
    <>
      <AccountHeader />

      <main className={style.devProfile}>
        <h1>Modifier mon profil</h1>
        <p>
          Vous arrivez "indisponible" à chaque connexion: passez "disponible"
          quand vous êtes prêt à travailler.
        </p>

        <section className={style.layout}>
          <form className={style.presentationCard} onSubmit={handleSubmit}>
            <div className={style.profileHeader}>
              <article className={style.avatar}>
                <p>{profile.user.firstname[0]}</p>
              </article>
              <article className={style.names}>
                {profile.user.firstname} {profile.user.lastname[0]}.
              </article>
            </div>

            <div className={style.name}>
              <article className={style.firstName}>
                {profile.user.firstname}
              </article>
              <article className={style.lastName}>
                {profile.user.lastname}
              </article>
            </div>

            <div className={style.stacks}>
              <article>Mes stacks</article>
              <p>Choisissez vos stacks</p>

              <ul className={style.stackList}>
                <li>
                  <input type="checkbox" /> Angular
                </li>
                <li>
                  <input type="checkbox" /> Docker
                </li>
                <li>
                  <input type="checkbox" /> Express
                </li>
                <li>
                  <input type="checkbox" /> JavaScript
                </li>
                <li>
                  <input type="checkbox" /> Next.js
                </li>
                <li>
                  <input type="checkbox" /> Node.js
                </li>
                <li>
                  <input type="checkbox" /> PostgreSQL
                </li>
                <li>
                  <input type="checkbox" /> React
                </li>
                <li>
                  <input type="checkbox" /> TypeScript
                </li>
                <li>
                  <input type="checkbox" /> Vue.js
                </li>
              </ul>
            </div>

            <div className={style.specialities}>
              <p>Choisissez vos spécialités</p>

              <ul>
                <li>
                  <SpecialityToggle label="Front-end" />
                </li>
                <li>
                  <SpecialityToggle label="Back-end" />
                </li>
                <li>
                  <SpecialityToggle label="Full-stack" />
                </li>
                <li>
                  <SpecialityToggle label="Mobile" />
                </li>
                <li>
                  <SpecialityToggle label="DevOps" />
                </li>
                <li>
                  <SpecialityToggle label="Data" />
                </li>
              </ul>
            </div>

            <div className={style.price}>
              <p>Tarif horaire</p>

              <input
                type="number"
                step={1}
                min={1}
                className={style.amount}
                value={priceHour}
                onChange={(event) => setPriceHour(event.target.value)}
              />

              <p>€ / heure</p>
              <p>
                Définissez votre tarif horaire. Le prix de la commande est figé
                lors de l'accord
              </p>
            </div>

            {message && (
              <p
                role="status"
                className={
                  isError
                    ? `${style.message} ${style.messageError}`
                    : style.message
                }
              >
                {message}
              </p>
            )}

            <div className={style.button}>
              <button type="submit" className={style.register}>
                Enregistrer
              </button>

              <button type="button" className={style.cancel}>
                Annuler
              </button>
            </div>
          </form>

          <div className={style.sideCard}>
            <article className={style.avatar}>
              <p>{profile.user.firstname[0]}</p>
            </article>
            <article className={style.name}>
              {profile.user.firstname} {profile.user.lastname[0]}.
            </article>
          </div>
        </section>
      </main>
    </>
  );
}
