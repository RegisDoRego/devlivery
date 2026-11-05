"use client";

import Link from "next/link";
import style from "./orders.module.css";
import { useState, useEffect, type SubmitEvent } from "react";
import type { APIError } from "@/types/api";
import { useRouter } from "next/navigation";

export default function NewOrderPage() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [stackId, setStackId] = useState("");
  const [stacks, setStacks] = useState<{ id: number; name: string }[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);
  const router = useRouter();

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setStackId("");
    setErrorMessage("");
  };

  useEffect(() => {
    fetch(
      (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001") +
        "/api/stacks",
    )
      .then((res) => res.json())
      .then(setStacks)
      .catch(() => setErrorMessage("Impossible de charger les stacks"));
  }, []);

  useEffect(() => {
    if (!isSuccess) return;

    const timer = setTimeout(() => {
      router.push("/orders/open");
    }, 3000);

    return () => clearTimeout(timer);
  }, [isSuccess, router]);

  const handleSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage("");
    setIsLoading(true);

    try {
      const response = await fetch(
        (process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001") +
          "/api/orders",
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            title,
            description,
            stackId: Number(stackId),
          }),
        },
      );
      if (!response.ok) {
        const error: APIError = await response.json();
        setErrorMessage(error.error);
        return <p>{errorMessage}</p>;
      }

      setIsSuccess(true);
      resetForm();
    } catch {
      setErrorMessage("Impossible de contacter le serveur");
      return <p>{errorMessage}</p>;
    } finally {
      setIsLoading(false);
    }
  };
  if (isSuccess) {
    return (
      <section className={style.formOrder}>
        <div className={`${style.formCard} ${style.success}`}>
          <h2>Commande enregistrée !</h2>
          <p>
            Plus qu'à l'assigner ou à attendre qu'un développeur se propose.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className={style.page}>
      <div>
        <Link className={style.cancel} href="/">
          ← Retour
        </Link>
        <h1>Nouvelle commande</h1>
      </div>

      <div className={style.card}>
        <h3>Ce qui se passe ensuite</h3>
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
            <span className={style.tracker}>4</span>Clôturée et payée
          </li>
        </ol>
      </div>

      <div className={style.card}>
        <form className={style.form} onSubmit={handleSubmit}>
          <label htmlFor="title">Titre</label>
          <input
            id="title"
            name="title"
            value={title}
            onChange={(event) => {
              setTitle(event.target.value);
            }}
            placeholder="Titre de la commande"
          />
          <label htmlFor="description">Description</label>
          <textarea
            id="description"
            name="description"
            value={description}
            onChange={(event) => {
              setDescription(event.target.value);
            }}
            cols={50}
            rows={10}
            placeholder="Décrivez le problème"
          ></textarea>
          <label htmlFor="stack">Stack concernée</label>
          <select
            className={style.select}
            id="stack"
            name="stack"
            value={stackId}
            onChange={(event) => {
              setStackId(event.target.value);
            }}
          >
            <option value="">Choisir une stack</option>
            {stacks.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <p>
            Commande ouverte : les développeurs disponibles se proposent et vos
            choisissez. Vous préférez un développeur précis ?{" "}
            <Link href="/developers">Voir les développeurs disponibles</Link>
          </p>
          <div className={style.conditions}>
            <h3>Prix et délais</h3>
            <p>
              Chaque développeur fixe son tarif ; vous voyez le prix avant de
              choisir. Faute de développeur retenu dans l'heure, la commande est
              annulée et rien n'est débité. Le paiement n'a lieu qu'à la fin,
              après validation. Première commande : vous enregistrez votre carte
              sur la page sécurisée de Stripe (aucun débit).
            </p>
          </div>
          <div className={style.buttons}>
            <button
              className={style.publish}
              type="submit"
              disabled={isLoading}
            >
              {isLoading ? "Envoi en cours..." : "Publier la commande"}
            </button>
            <button className={style.cancel} type="button" onClick={resetForm}>
              Annuler
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
