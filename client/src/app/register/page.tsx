"use client";

import { useState, type SubmitEvent } from "react";
import { useRouter } from "next/navigation";
import style from "./register.module.css";
import type { NextApiRequest, NextApiResponse } from "next";

export default function Register(req: NextApiRequest, res: NextApiResponse) {
  const [firstname, setFirstname] = useState("");
  const [lastname, setLastname] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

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

      const response = await fetch("http://localhost:3001/api/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ firstname, lastname, email, password, confirm }),
      });
      if (!response.ok) {
        setErrorMessage("L'enregistrement a échoué");
        return;
      }

      router.push("/");
    } catch {
      setErrorMessage("Impossible de contacter le serveur");
    } finally {
      setIsLoading(false);
    }
  };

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
          <button type="submit" className={style.okButton} aria-label="Entrer">
            OK
          </button>
        </form>
      </div>
    </section>
  );
}
