"use client";
import style from "./view.module.css";
import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Chat from "../../components/Chat/Chat";
import { Orders } from "@/types/types";
import { getOrderById, proposeOnOrder } from "@/app/lib/api";
import { getAuthenticatedUser } from "@/app/lib/auth";

export default function ViewOrder() {
  return (
    <Suspense fallback={null}>
      <OrderContent />
    </Suspense>
  );
}

function OrderContent() {
  const { id } = useParams<{ id: string }>();
  const [order, setOrder] = useState<Orders | null>(null);
  const [error, setError] = useState("");
  const [priceHour, setPriceHour] = useState<string | null>(null);
  const [proposal, setProposal] = useState<"idle" | "sent" | "error">("idle");

  useEffect(() => {
    async function loadOrder() {
      try {
        const response = await getOrderById(Number(id));
        setOrder(response);
      } catch (err) {
        console.error(err);
        setError("Commande introuvable");
      }
    }
    loadOrder();
  }, [id]);

  useEffect(() => {
    getAuthenticatedUser()
      .then((user) => setPriceHour(user.priceHour ?? null))
      .catch(() => setPriceHour(null)); // keep the button usable without a price
  }, []);

  if (error) return <p>{error}</p>;
  if (!order) return <p>Chargement…</p>;

  async function handlePropose() {
    try {
      await proposeOnOrder(orderId);
      setProposal("sent");
    } catch (err) {
      console.error(err);
      setProposal("error");
    }
  }

  const { id: orderId, title, description, stack, client } = order;

  return (
    <section className={style.orderBoard}>
      <h1>Commande</h1>
      <article className={style.orderCard}>
        <h3>{title}</h3>
        <p>{stack.name}</p> <p>Publiée il y a 10 min</p>
        <p>{description}</p>
        <p>
          {client.firstname} {client.lastname.charAt(0)} ·⭐ 4,8 comme cliente
        </p>
        <div className={style.progress}></div>{" "}
        <p>Étape 1 sur 4 · A la recherche d'un développeur</p>
        <button
          className={style.button}
          onClick={handlePropose}
          disabled={proposal === "sent"}
        >
          {proposal === "sent"
            ? "Proposition envoyée"
            : priceHour
              ? `Me proposer ${priceHour} € / h`
              : "Me proposer"}
        </button>
        {proposal === "error" && <p>Impossible d'envoyer la proposition</p>}
      </article>
      <article>
        <Chat orderId={orderId} />
      </article>
    </section>
  );
}
