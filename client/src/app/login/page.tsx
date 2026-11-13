"use client";

import Link from "next/link";
import { useState, type SubmitEvent } from "react";
import { useRouter } from "next/navigation";
import style from "./login.module.css";
import { socket } from "@/app/lib/socket";
import { API_URL } from "@/app/lib/api";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const router = useRouter();

  const handleSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage("");
    setIsLoading(true);

    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      if (!response.ok) {
        setErrorMessage(
          response.status === 401
            ? "E-mail ou mot de passe incorrect"
            : "Échec de la connexion",
        );
        return;
      }
      setEmail("");
      setPassword("");
      socket.disconnect();
      // Redirection page d'accueil
      router.push("/");
    } catch {
      setErrorMessage("Impossible de contacter le serveur");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section className={style.formLogin} aria-label="Formulaire login">
      <div className={style.formCard}>
        <h1 className={style.title}>Connexion</h1>
        <form className={style.form} onSubmit={handleSubmit}>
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

          <button
            type="submit"
            disabled={isLoading}
            className={style.okButton}
            aria-label="Entrer"
          >
            Se connecter
          </button>
          <p className={style.authLink}>
            Vous n'avez pas encore de compte ?{" "}
            <Link href="/register">Inscription</Link>
          </p>
        </form>
        {errorMessage && (
          <p role="alert" className={`${style.toast} ${style.toastError}`}>
            {errorMessage}
          </p>
        )}
      </div>
    </section>
  );
}
