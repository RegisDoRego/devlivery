"use client";

import style from "./account.module.css";
import Link from "next/link";
import { type SubmitEvent, useState, useEffect } from "react";
import { updateMyAccount, changeMyPassword } from "@/app/lib/api";
import { getAuthenticatedUser } from "@/app/lib/auth";
import type { AuthenticatedUser } from "@/types/types";

// Mon compte : les informations du compte, les mêmes pour un client et un développeur.
// La fiche développeur (stacks, tarif) reste sur /dashboard/profile.
export default function AccountPage() {
  const [user, setUser] = useState<AuthenticatedUser | null>(null);
  const [loadError, setLoadError] = useState("");

  const [emailChanged, setEmailChanged] = useState(false);
  const [identityMessage, setIdentityMessage] = useState("");
  const [identityError, setIdentityError] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");

  useEffect(() => {
    getAuthenticatedUser()
      .then(setUser)
      .catch(() =>
        setLoadError("Impossible de charger votre compte. Reconnectez-vous."),
      );
  }, []);

  async function saveIdentity(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setIdentityMessage("");
    setIdentityError("");
    try {
      const updated = await updateMyAccount({
        firstname: String(form.get("firstname")),
        lastname: String(form.get("lastname")),
        email: String(form.get("email")),
        // Envoyé seulement si l'e-mail change (le champ n'existe alors pas dans le formulaire)
        currentPassword: form.get("currentPassword")
          ? String(form.get("currentPassword"))
          : undefined,
      });
      setUser((previous) =>
        previous ? { ...previous, ...updated } : previous,
      );
      setEmailChanged(false);
      setIdentityMessage("Informations enregistrées.");
    } catch (error) {
      setIdentityError(
        error instanceof Error ? error.message : "Erreur inconnue",
      );
    }
  }

  async function savePassword(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    // Gardé avant le premier await : React vide event.currentTarget après le clic
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    setPasswordMessage("");
    setPasswordError("");
    try {
      await changeMyPassword({
        currentPassword: String(form.get("currentPassword")),
        newPassword: String(form.get("newPassword")),
        confirm: String(form.get("confirm")),
      });
      formElement.reset();
      setPasswordMessage("Mot de passe modifié.");
    } catch (error) {
      setPasswordError(
        error instanceof Error ? error.message : "Erreur inconnue",
      );
    }
  }

  return (
    <>
      <div className={style.account}>
        <h1>Mon compte</h1>
        <p>
          Un seul compte pour commander et, si vous êtes développeur, pour
          réaliser des commandes.
        </p>

        {loadError && (
          <p role="alert" className={style.alert}>
            {loadError} <Link href="/login">Se connecter</Link>
          </p>
        )}

        {!user && !loadError && <p>Chargement du compte…</p>}

        {user && (
          <>
            <section className={style.card} aria-labelledby="identity-title">
              <h2 id="identity-title">Mes informations</h2>
              <form className={style.form} onSubmit={saveIdentity}>
                <div className={style.field}>
                  <label htmlFor="firstname">Prénom</label>
                  <input
                    id="firstname"
                    name="firstname"
                    autoComplete="given-name"
                    required
                    maxLength={100}
                    defaultValue={user.firstname}
                  />
                </div>
                <div className={style.field}>
                  <label htmlFor="lastname">Nom</label>
                  <input
                    id="lastname"
                    name="lastname"
                    autoComplete="family-name"
                    required
                    maxLength={100}
                    defaultValue={user.lastname}
                    aria-describedby="lastname-hint"
                  />
                  <p id="lastname-hint" className={style.hint}>
                    Les autres membres voient « {user.firstname}{" "}
                    {user.lastname[0]}. » : jamais votre nom complet ni votre
                    e-mail.
                  </p>
                </div>
                <div className={style.field}>
                  <label htmlFor="email">Adresse e-mail</label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    defaultValue={user.email}
                    onChange={(event) =>
                      setEmailChanged(event.target.value !== user.email)
                    }
                  />
                </div>
                {/* L'e-mail sert à se connecter : le changer demande le mot de passe (vérifié aussi par l'API) */}
                {emailChanged && (
                  <div className={style.field}>
                    <label htmlFor="identity-password">
                      Mot de passe actuel
                    </label>
                    <input
                      id="identity-password"
                      name="currentPassword"
                      type="password"
                      autoComplete="current-password"
                      required
                      aria-describedby="identity-password-hint"
                    />
                    <p id="identity-password-hint" className={style.hint}>
                      Demandé pour changer d&apos;adresse e-mail.
                    </p>
                  </div>
                )}
                {identityError && (
                  <p role="alert" className={style.alert}>
                    {identityError}
                  </p>
                )}
                {identityMessage && (
                  <p role="status" className={style.success}>
                    {identityMessage}
                  </p>
                )}
                <div>
                  <button type="submit" className={style.button}>
                    Enregistrer
                  </button>
                </div>
              </form>
            </section>

            <section className={style.card} aria-labelledby="password-title">
              <h2 id="password-title">Mot de passe</h2>
              <form className={style.form} onSubmit={savePassword}>
                {/* Pour les gestionnaires de mots de passe : le compte concerné */}
                <input
                  type="email"
                  name="username"
                  autoComplete="username"
                  value={user.email}
                  readOnly
                  hidden
                />
                <div className={style.field}>
                  <label htmlFor="currentPassword">Mot de passe actuel</label>
                  <input
                    id="currentPassword"
                    name="currentPassword"
                    type="password"
                    autoComplete="current-password"
                    required
                  />
                </div>
                <div className={style.field}>
                  <label htmlFor="newPassword">Nouveau mot de passe</label>
                  <input
                    id="newPassword"
                    name="newPassword"
                    type="password"
                    autoComplete="new-password"
                    required
                    minLength={8}
                    maxLength={16}
                    aria-describedby="new-password-hint"
                  />
                  <p id="new-password-hint" className={style.hint}>
                    8 à 16 caractères, avec une majuscule, une minuscule, un
                    chiffre et un caractère spécial.
                  </p>
                </div>
                <div className={style.field}>
                  <label htmlFor="confirm">
                    Nouveau mot de passe, encore une fois
                  </label>
                  <input
                    id="confirm"
                    name="confirm"
                    type="password"
                    autoComplete="new-password"
                    required
                    minLength={8}
                    maxLength={16}
                  />
                </div>
                {passwordError && (
                  <p role="alert" className={style.alert}>
                    {passwordError}
                  </p>
                )}
                {passwordMessage && (
                  <p role="status" className={style.success}>
                    {passwordMessage}
                  </p>
                )}
                <div>
                  <button type="submit" className={style.button}>
                    Changer le mot de passe
                  </button>
                </div>
              </form>
            </section>
          </>
        )}

        {!user?.hasDeveloperProfile && (
          <div className={style.devButtonContainer}>
            <Link href="/dashboard/profile" className={style.button}>
              Devenir développeur
            </Link>
          </div>
        )}

        {user?.hasDeveloperProfile && (
          <div className={style.developerSection}>
            <Link href="/dashboard/profile" className={style.developerButton}>
              Mon profil développeur
            </Link>

            <p className={style.supportText}>
              Pour supprimer votre compte veuillez contacter le support
              technique.
            </p>
          </div>
        )}
      </div>
    </>
  );
}
