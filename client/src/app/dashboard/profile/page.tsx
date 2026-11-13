"use client";

import style from "../profile/profile.module.css";
import SpecialityToggle from "../../components/SpecialityToggle/specialityToggle";
import React, { useState, useEffect } from "react";
import type { Devs, Stack } from "@/types/types";
import {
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
    if (!profile) return;
    // profile contient la dernière version confirmée par l'API.
    setPriceHour(String(profile.priceHour));
    setSelectedStacks(profile.stacks.map((item) => item.stack.id));
    setSelectedSpecialities(
      profile.specialities.map((item) => item.speciality),
    );
    setMessage("");
    setIsError(false);
  }

  if (loadError) return <p role="alert">{loadError}</p>;

  if (!profile) {
    return <p>Chargement du profil…</p>;
  }

  async function handleSubmit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!profile || isSaving) return;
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
      const updatedProfile = await updateMyProfile({
        priceHour: Number(priceHour),
        specialities: selectedSpecialities,
        stacks: selectedStacks,
      });

      setProfile(updatedProfile);
      setPriceHour(String(updatedProfile.priceHour));
      setSelectedStacks(updatedProfile.stacks.map((item) => item.stack.id));
      setSelectedSpecialities(
        updatedProfile.specialities.map((item) => item.speciality),
      );
      setIsError(false);
      setMessage("Votre profil a été mis à jour avec succès !");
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
        <h1>Modifier mon profil</h1>
        <p>
          Choisissez vos stacks, une ou deux spécialités et votre tarif horaire.
          Votre disponibilité se règle dans le menu en haut de la page.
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
                    : style.message
                }
              >
                {message}
              </p>
            )}

            <div className={style.button}>
              <button
                type="submit"
                className={style.register}
                disabled={isSaving}
              >
                {isSaving ? "Enregistrement…" : "Enregistrer"}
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
