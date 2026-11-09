"use client";

import Link from "next/link";
import style from "./orders.module.css";
import { useState, useEffect, type SubmitEvent } from "react";
import { useRouter } from "next/navigation";
import { createOrder, getAllStacks } from "@/app/lib/api";
import type { Stack } from "@/types/types";

export default function NewOrderPage() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [stackId, setStackId] = useState("");
  const [stacks, setStacks] = useState<Stack[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [createdOrderId, setCreatedOrderId] = useState<number | null>(null);
  const router = useRouter();

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setStackId("");
    setErrorMessage("");
  };

  useEffect(() => {
    getAllStacks()
      .then(setStacks)
      .catch(() => setErrorMessage("Impossible de charger les stacks"));
  }, []);

  useEffect(() => {
    if (createdOrderId === null) return;

    const timer = setTimeout(() => {
      router.push(`/orders/${createdOrderId}`);
    }, 3000);

    return () => clearTimeout(timer);
  }, [createdOrderId, router]);

  const handleSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage("");
    setIsLoading(true);

    try {
      const order = await createOrder({
        title,
        description,
        stackId: Number(stackId),
      });
      setCreatedOrderId(order.id);
      resetForm();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Impossible de contacter le serveur",
      );
    } finally {
      setIsLoading(false);
    }
  };
  if (createdOrderId !== null) {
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
            Commande ouverte : les développeurs disponibles se proposent et vous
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
          {errorMessage && <p className={style.error}>{errorMessage}</p>}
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
