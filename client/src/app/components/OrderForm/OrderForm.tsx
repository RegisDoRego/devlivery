"use client";

import Link from "next/link";
import style from "./orderForm.module.css";
import { useState, useEffect, type SubmitEvent } from "react";
import { useRouter } from "next/navigation";
import {
  createDirectOffer,
  createOrder,
  getAllStacks,
  getDevById,
} from "@/app/lib/api";
import type { Stack } from "@/types/types";

interface OrderFormProps {
  // absent= commande ouverte; présent = demande directe
  developerId?: number;
}

export default function OrderForm({ developerId }: OrderFormProps) {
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
    async function loadStacks() {
      try {
        if (developerId !== undefined) {
          const developer = await getDevById(developerId);
          setStacks(developer.stacks.map(({ stack }) => stack));
        } else {
          setStacks(await getAllStacks());
        }
      } catch {
        setErrorMessage("Impossible de charger les stacks");
      }
    }
    loadStacks();
  }, [developerId]);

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
      const orderData = {
        title,
        description,
        stackId: Number(stackId),
      };

      if (developerId !== undefined) {
        // Demande directe: la commande est réservée à ce developpeur
        const directOffer = await createDirectOffer(developerId, orderData);
        setCreatedOrderId(directOffer.orderId);
      } else {
        // commande ouverte: visible par tous les développeurs
        const order = await createOrder(orderData);
        setCreatedOrderId(order.id);
      }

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

  const submitLabel =
    developerId !== undefined ? "Envoyer la demande" : "Publier la commande";
  // Après l'envoi : message de confirmation, puis redirection vers la commande
  if (createdOrderId !== null) {
    return (
      <section className={style.formOrder}>
        <div className={style.formCard} role="status">
          <h2>Commande enregistrée !</h2>

          <p>
            {developerId !== undefined
              ? "Le développeur a 15 minutes pour accepter ou refuser votre demande."
              : "Les développeurs disponibles peuvent maintenant se proposer."}
          </p>
        </div>
      </section>
    );
  }

  // Avant l'envoi : le formulaire
  return (
    <form className={style.form} onSubmit={handleSubmit}>
      <label htmlFor="title">Titre</label>
      <input
        id="title"
        name="title"
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        placeholder="Titre de la commande"
      />

      <label htmlFor="description">Description</label>
      <textarea
        id="description"
        name="description"
        value={description}
        onChange={(event) => setDescription(event.target.value)}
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
        onChange={(event) => setStackId(event.target.value)}
      >
        <option value="">Choisir une stack</option>
        {stacks.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
          </option>
        ))}
      </select>

      {developerId === undefined && (
        <p>
          Commande ouverte : les développeurs disponibles se proposent et vous
          choisissez. Vous préférez un développeur précis ?{" "}
          <Link href="/developers">Voir les développeurs disponibles</Link>
        </p>
      )}

      <div className={style.conditions}>
        <h3>Prix et délais</h3>
        <p>
          Chaque développeur fixe son tarif ; vous voyez le prix avant de
          choisir. Faute de développeur retenu dans l'heure, la commande est
          annulée et rien n'est débité. Le paiement n'a lieu qu'à la fin, après
          validation. Première commande : vous enregistrez votre carte sur la
          page sécurisée de Stripe (aucun débit).
        </p>
      </div>

      {errorMessage && (
        <p role="alert" className={style.error}>
          {errorMessage}
        </p>
      )}

      <div className={style.buttons}>
        <button className={style.publish} type="submit" disabled={isLoading}>
          {isLoading ? "Envoi en cours..." : submitLabel}
        </button>
        <button className={style.cancel} type="button" onClick={resetForm}>
          Annuler
        </button>
      </div>
    </form>
  );
}
