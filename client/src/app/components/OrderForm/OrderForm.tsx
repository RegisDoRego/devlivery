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
  createCheckout,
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
      router.push("/dashboard/client");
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
        // Demande directe : la commande est réservée à ce developpeur
        const directOffer = await createDirectOffer(developerId, orderData);
        try {
          window.location.assign(await createCheckout(directOffer.proposalId));
        } catch {
          // La commande existe déjà : ne pas laisser renvoyer le formulaire
          router.push(`/orders/${directOffer.orderId}`);
        }
        return;
      } else {
        // commande ouverte : visible par tous les développeurs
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
    developerId !== undefined
      ? "Payer et envoyer la demande"
      : "Publier la commande";
  // Après l'envoi : message de confirmation, puis redirection vers la commande
  if (createdOrderId !== null) {
    return (
      <section className={style.formOrder}>
        <div className={style.formCard} role="status">
          <h2>Commande enregistrée !</h2>

          <p>
            {developerId !== undefined
              ? "Votre demande a été envoyée au développeur."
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
        required
        maxLength={150}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        placeholder="Titre de la commande"
      />

      <label htmlFor="description">Description</label>
      <textarea
        id="description"
        name="description"
        required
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
        required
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
        <h3>Tarif et suivi</h3>
        <p>
          Chaque commande est un forfait d&apos;une heure, au tarif du
          développeur choisi. La somme est réservée sur votre carte quand vous
          choisissez le développeur, puis débitée quand vous confirmez la fin du
          travail. Sans réponse de votre part, elle l&apos;est automatiquement
          15 minutes après lecture de la notification, ou au plus tard 24 heures
          après la fin du travail.
        </p>
        <p>
          Paiement fictif : aucune somme réelle n&apos;est débitée. Utilisez la
          carte de test 4242 4242 4242 4242.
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
          Effacer le formulaire
        </button>
      </div>
    </form>
  );
}
