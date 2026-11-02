"use client";

import { useState, type SubmitEvent } from "react";
import { useRouter } from "next/navigation";
import style from "./register.module.css";
import Link from "next/link";

export default function Register() {
  const [firstname, setFirstname] = useState("");
  const [lastname, setLastname] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);

  const router = useRouter();

  const handleSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage("");
    setIsLoading(true);

    try {
      if (password !== confirm) {
        setErrorMessage("Les mots de passe ne correspondent pas !");
        return;
      }

      const response = await fetch(
        (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001") +
          "/api/auth/register",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            firstname,
            lastname,
            email,
            password,
            confirm,
          }),
        },
      );
      if (!response.ok) {
        setErrorMessage(
          response.status === 409
            ? "Cet e-mail est déjà utilisé"
            : "L'enregistrement a échoué",
        );
        return;
      }

      setIsSuccess(true);
    } catch {
      setErrorMessage("Impossible de contacter le serveur");
    } finally {
      setIsLoading(false);
    }
  };
  if (isSuccess) {
    return (
      <section className={style.formRegister} aria-label="Inscription réussie">
        <div className={`${style.formCard} ${style.success}`}>
          <p role="status">Votre compte a bien été créé.</p>
          <Link href="/login">Se connecter</Link>
        </div>
      </section>
    );
  }

  return (
    <section
      className={style.formRegister}
      aria-label="Formulaire d'inscription"
    >
      <div className={style.formCard}>
        <h1 className={style.title}>Créer un compte</h1>
        <form className={style.form} onSubmit={handleSubmit}>
          <input
            type="text"
            name="firstname"
            id="firstname"
            placeholder="Prénom"
            value={firstname}
            onChange={(e) => setFirstname(e.target.value)}
            required
            className={style.input}
            aria-label="prénom"
          />

          <input
            type="text"
            name="lastname"
            id="lastname"
            placeholder="Nom"
            value={lastname}
            onChange={(e) => setLastname(e.target.value)}
            required
            className={style.input}
            aria-label="Nom de famille"
          />

          <input
            type="email"
            name="email"
            id="email"
            placeholder="E-mail"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className={style.input}
            aria-label="E-mail"
          />

          <input
            type="password"
            name="password"
            id="password"
            placeholder="Mot de passe"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className={style.input}
            aria-label="mot de passe"
          />

          <input
            type="password"
            name="confirm"
            id="confirm"
            placeholder="Confirmation mot de passe"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            required
            className={style.input}
            aria-label="confirmation mot de passe"
          />
          {errorMessage && (
            <p role="alert" className={style.error}>
              {errorMessage}
            </p>
          )}
          <button type="submit" className={style.okButton} aria-label="Entrer">
            Créer votre compte
          </button>
        </form>
      </div>
    </section>
  );
}
