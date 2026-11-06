"use client";
import style from "./view.module.css";
import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Chat from "../../components/Chat/Chat";
import { Orders } from "@/types/types";
import { getOrderById } from "@/app/lib/api";

// Libellé de l'étape selon le statut de la commande
const STEPS = {
  searching: "Étape 1 sur 4 · À la recherche d'un développeur",
  in_progress: "Étape 2 sur 4 · En cours",
  awaiting_validation: "Étape 3 sur 4 · Terminée, à valider",
  closed: "Étape 4 sur 4 · Clôturée et payée",
  cancelled: "Commande annulée",
};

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

  if (error) return <p>{error}</p>;
  if (!order) return <p>Chargement…</p>;

  const {
    id: orderId,
    title,
    description,
    stack,
    client,
    status,
    canChat,
  } = order;

  return (
    <section className={style.orderBoard}>
      <h1>Commande</h1>
      <div className={style.layout}>
        <article className={style.orderCard}>
          <h3>{title}</h3>
          <p>{stack.name}</p> <p>Publiée il y a 10 min</p>
          <p>{description}</p>
          <p>
            {client.firstname} {client.lastname.charAt(0)} ·⭐ 4,8 comme cliente
          </p>
          <div className={style.progress}></div>{" "}
          <p className={style.step}>{STEPS[status]}</p>
          {status === "searching" && (
            <button className={style.button}>Me proposer 45 €</button>
          )}
        </article>

        {/* L'API décide : client ou développeur de la commande, et commande démarrée */}
        <div className={style.chatColumn}>
          {canChat ? (
            <Chat orderId={orderId} />
          ) : (
            <p className={style.chatClosed}>
              La messagerie s'ouvre quand la commande démarre, pour le client et
              le développeur choisi.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
