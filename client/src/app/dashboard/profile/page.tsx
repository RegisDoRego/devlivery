"use client";

import style from "../profile/profile.module.css";
import SpecialityToggle from "../../components/SpecialityToggle/specialityToggle";
import React, { useState, useEffect } from "react";
import type { Devs, Stack } from "@/types/types";
import {
  getMe,
  getMyProfile,
  updateMyProfile,
  createMyProfile,
  getAllStacks,
} from "@/app/lib/api";

const specialities = [
  { value: "front", label: "Front-end" },
  { value: "back", label: "Back-end" },
  { value: "fullstack", label: "Full-stack" },
  { value: "mobile", label: "Mobile" },
  { value: "devops", label: "DevOps" },
  { value: "data", label: "Données" },
];

export default function ProfilePage() {
  const [user, setUser] = useState<{
    firstname: string;
    lastname: string;
  } | null>(null);
  const [profile, setProfile] = useState<Devs | null>(null);
  const [priceHour, setPriceHour] = useState("");
  const [stacks, setStacks] = useState<Stack[]>([]);
  const [selectedStacks, setSelectedStacks] = useState<number[]>([]);
  const [selectedSpecialities, setSelectedSpecialities] = useState<string[]>(
    [],
  );
  const [loadError, setLoadError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);

  useEffect(() => {
    async function loadProfile() {
      try {
        const availableStacks = await getAllStacks();
        setStacks(availableStacks);
        const currentUser = await getMe();
        setUser(currentUser);

        try {
          const response = await getMyProfile();
          setProfile(response);
          setPriceHour(String(response.priceHour));
          setSelectedStacks(response.stacks.map((item) => item.stack.id));
          setSelectedSpecialities(
            response.specialities.map((item) => item.speciality),
          );
        } catch {
          // Client sans profil développeur : formulaire vierge.
          setProfile(null);
        }
      } catch {
        setLoadError("Impossible de charger les stacks.");
      }
    }

    loadProfile();
  }, []);

  // Le message de félicitation disparaît après 5 secondes
  // Les messages d'erreur ne disparaissent pas automatiquement
  useEffect(() => {
    if (!message || isError) return;

    const timer = setTimeout(() => {
      setMessage("");
    }, 5000);

    return () => clearTimeout(timer);
  }, [message, isError]);

  // Comme à l'inscription : retirer un choix existant, ou ajouter un nouveau choix.
  function toggleStack(id: number) {
    if (selectedStacks.includes(id)) {
      setSelectedStacks(selectedStacks.filter((stackId) => stackId !== id));
    } else {
      setSelectedStacks([...selectedStacks, id]);
    }
    setMessage("");
  }

  function toggleSpeciality(value: string) {
    if (selectedSpecialities.includes(value)) {
      setSelectedSpecialities(
        selectedSpecialities.filter((item) => item !== value),
      );
    } else if (selectedSpecialities.length < 2) {
      setSelectedSpecialities([...selectedSpecialities, value]);
    }
    setMessage("");
  }

  function resetForm() {
    if (profile) {
      setPriceHour(String(profile.priceHour));
      setSelectedStacks(profile.stacks.map((item) => item.stack.id));
      setSelectedSpecialities(
        profile.specialities.map((item) => item.speciality),
      );
    } else {
      setPriceHour("");
      setSelectedStacks([]);
      setSelectedSpecialities([]);
    }

    setMessage("");
    setIsError(false);
  }

  const isDeveloper = profile !== null;

  if (loadError) return <p role="alert">{loadError}</p>;

  async function handleSubmit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSaving) return;
    setMessage("");
    if (selectedStacks.length === 0 || selectedSpecialities.length === 0) {
      setIsError(true);
      setMessage(
        "Choisissez au moins une stack et une spécialité (deux maximum).",
      );
      return;
    }

    setIsSaving(true);
    try {
      const profileData = {
        priceHour: Number(priceHour),
        specialities: selectedSpecialities,
        stacks: selectedStacks,
      };

      const updatedProfile = isDeveloper
        ? await updateMyProfile(profileData)
        : await createMyProfile(profileData);

      setProfile(updatedProfile);
      setPriceHour(String(updatedProfile.priceHour));
      setSelectedStacks(updatedProfile.stacks.map((item) => item.stack.id));
      setSelectedSpecialities(
        updatedProfile.specialities.map((item) => item.speciality),
      );
      setIsError(false);
      setMessage(
        isDeveloper
          ? "Votre profil a été mis à jour avec succès !"
          : "Félicitations ! Votre profil développeur a été créé.",
      );
    } catch (error) {
      console.error("Erreur lors de l'enregistrement du profil :", error);
      setIsError(true);
      setMessage(
        error instanceof Error
          ? error.message
          : "Impossible de mettre à jour votre profil, réessayez.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <>
      <main className={style.devProfile}>
        <h1>{isDeveloper ? "Modifier mon profil" : "Devenir développeur"}</h1>
        <p>
          Choisissez vos stacks, une ou deux spécialités et votre tarif horaire.
          Votre disponibilité se règle dans le menu en haut de la page.
        </p>

        <section className={style.layout}>
          <form className={style.presentationCard} onSubmit={handleSubmit}>
            <div className={style.profileHeader}>
              <article className={style.avatar}>
                <p>{user?.firstname?.[0]}</p>
              </article>
              <article className={style.names}>
                {user?.firstname} {user?.lastname?.[0]}.
              </article>
            </div>

            <div className={style.name}>
              <article className={style.firstName}>{user?.firstname}</article>
              <article className={style.lastName}>{user?.lastname}</article>
            </div>

            <div className={style.stacks}>
              <article>Mes stacks</article>
              <p>Choisissez vos stacks</p>

              <ul className={style.stackList}>
                {stacks.map((stack) => (
                  <li key={stack.id}>
                    <label>
                      <input
                        type="checkbox"
                        checked={selectedStacks.includes(stack.id)}
                        onChange={() => toggleStack(stack.id)}
                        disabled={isSaving}
                      />{" "}
                      {stack.name}
                    </label>
                  </li>
                ))}
              </ul>
            </div>

            <div className={style.specialities}>
              <p>Choisissez une ou deux spécialités</p>
              <ul>
                {specialities.map((speciality) => (
                  <li key={speciality.value}>
                    <SpecialityToggle
                      label={speciality.label}
                      isOn={selectedSpecialities.includes(speciality.value)}
                      onToggle={() => toggleSpeciality(speciality.value)}
                      disabled={
                        isSaving ||
                        (selectedSpecialities.length === 2 &&
                          !selectedSpecialities.includes(speciality.value))
                      }
                    />
                  </li>
                ))}
              </ul>
            </div>

            <div className={style.price}>
              <p>Tarif horaire</p>

              <input
                type="number"
                aria-label="Tarif horaire en euros"
                required
                disabled={isSaving}
                step={1}
                min={1}
                className={style.amount}
                value={priceHour}
                onChange={(event) => {
                  setPriceHour(event.target.value);
                  setMessage("");
                }}
              />

              <p>€ / heure</p>
              <p>
                Définissez votre tarif horaire. Le prix de la commande est figé
                lors de l&apos;accord
              </p>
            </div>

            {message && (
              <p
                role={isError ? "alert" : "status"}
                className={
                  isError
                    ? `${style.message} ${style.messageError}`
                    : style.messageSuccess
                }
              >
                {!isError && "✓"}
                {message}
              </p>
            )}

            <div className={style.button}>
              <button
                type="submit"
                className={style.register}
                disabled={isSaving}
              >
                {isSaving
                  ? "Enregistrement…"
                  : isDeveloper
                    ? "Enregistrer"
                    : "Devenir développeur"}
              </button>

              <button
                type="button"
                className={style.cancel}
                onClick={resetForm}
                disabled={isSaving}
              >
                Annuler
              </button>
            </div>
          </form>

          <div className={style.sideCard}>
            <article className={style.avatar}>
              <p>{user?.firstname?.[0]}</p>
            </article>
            <article className={style.name}>
              {user?.firstname} {user?.lastname?.[0]}.
            </article>
          </div>
        </section>
      </main>
    </>
  );
}
