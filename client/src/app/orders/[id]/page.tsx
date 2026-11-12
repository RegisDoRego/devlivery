"use client";
import style from "./view.module.css";
import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Chat from "../../components/Chat/Chat";
import { AuthenticatedUser, Orders, Proposal } from "@/types/types";
import {
  acceptProposal,
  declineProposal,
  getOrderById,
  getOrderProposals,
  proposeOnOrder,
  cancelOrder,
} from "@/app/lib/api";
import { getAuthenticatedUser } from "@/app/lib/auth";
import { socket } from "@/app/lib/socket";
import { formatPrice } from "@/app/lib/format";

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
  const [user, setUser] = useState<AuthenticatedUser | null>(null);
  const [proposalStatus, setProposalStatus] = useState<
    "idle" | "sent" | "error"
  >("idle");
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [answeringId, setAnsweringId] = useState<number | null>(null);
  const [answerError, setAnswerError] = useState("");
  const [now, setNow] = useState(() => Date.now());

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
      .then(setUser)
      .catch(() => setUser(null));
  }, []);

  // Proposals expire after 15 min: re-check every 30 s so expired ones disappear
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    getOrderProposals(Number(id))
      .then(setProposals)
      .catch(() => {}); // 403 for a developer viewing the order: nothing to show
  }, [id]);

  useEffect(() => {
    const onProposal = (incoming: Proposal) => {
      if (incoming.orderId !== Number(id)) return;
      setProposals((previous) =>
        previous.some((p) => p.id === incoming.id)
          ? previous
          : [...previous, incoming],
      );
    };

    socket.on("proposal:new", onProposal);
    return () => {
      socket.off("proposal:new", onProposal);
    };
  }, [id]);

  // Côté dev, le client a répondu à la proposition

  useEffect(() => {
    const onNotification = async (notification: {
      type: string;
      orderId: number;
    }) => {
      if (
        notification.type !== "order:status" ||
        notification.orderId !== Number(id)
      )
        return;
      setProposalStatus("idle"); // declined: the button is usable again
      try {
        setOrder(await getOrderById(Number(id))); // accepted: new status → Chat remounts
      } catch (err) {
        console.error(err);
      }
    };

    socket.on("notification", onNotification);
    return () => {
      socket.off("notification", onNotification);
    };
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
    canPropose,
    canCancel,
  } = order;
  const activeProposals = proposals.filter(
    (proposal) => new Date(proposal.expiresAt).getTime() > now,
  );

  async function handlePropose() {
    try {
      await proposeOnOrder(orderId);
      setProposalStatus("sent");
    } catch (err) {
      console.error(err);
      setProposalStatus("error");
    }
  }

  async function handleDecline(proposalId: number) {
    setAnsweringId(proposalId);
    setAnswerError("");
    try {
      await declineProposal(proposalId);
      setProposals((previous) => previous.filter((p) => p.id !== proposalId));
    } catch (err) {
      console.error(err);
      setAnswerError("Impossible de refuser la proposition");
    } finally {
      setAnsweringId(null);
    }
  }

  async function handleAccept(proposalId: number) {
    setAnsweringId(proposalId);
    setAnswerError("");
    try {
      await acceptProposal(proposalId);
    } catch (err) {
      console.error(err);
      setAnswerError("Impossible d'accepter la proposition");
      setAnsweringId(null);
      return;
    }

    // Acceptée : plus rien à choisir, et la commande a changé de statut
    setProposals([]);
    setAnsweringId(null);
    try {
      setOrder(await getOrderById(orderId));
    } catch (err) {
      console.error(err); // the acceptance did go through: don't show an acceptance error
    }
  }

 async function handleCancel() {
    try {
      await cancelOrder(orderId);
      setOrder(await getOrderById(orderId));
    } catch (error) {
    setAnswerError("Impossible d'annuler la commande");
    }
  }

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
                <p className={status === "cancelled" ? `${style.step} ${style.cancelled}` : style.step}>{STEPS[status]}</p>
          {canPropose && (
            <button
              className={style.button}
              onClick={handlePropose}
              disabled={proposalStatus === "sent"}
            >
              {proposalStatus === "sent"
                ? "Proposition envoyée"
                : user?.priceHour
                  ? `Me proposer ${formatPrice(user.priceHour)} € / h`
                  : "Me proposer"}
            </button>
          )}
          {proposalStatus === "error" && (
            <p>Impossible d'envoyer la proposition</p>
          )}

          {canCancel && (
            <button className={style.button} onClick={handleCancel}>
              Annuler la commande
            </button>
            )}

          {status === "searching" &&
            activeProposals.map((proposal) => (
              <div key={proposal.id}>
                <p>{proposal.developerName} se propose</p>

                <button className={style.button}
                  onClick={() => handleAccept(proposal.id)}
                  disabled={answeringId !== null}
                >
                  {answeringId === proposal.id
                    ? "…"
                    : `Accepter ${formatPrice(proposal.priceHour)} € / h`}
                </button>

                <button 
                className ={style.button}
                  onClick={() => handleDecline(proposal.id)}
                  disabled={answeringId !== null}
                >
                  {answeringId === proposal.id ? "…" : "Refuser"}
                </button>
              </div>
            ))}
          {answerError && <p>{answerError}</p>}
        </article>

        {/* L'API décide : client ou développeur de la commande, et commande démarrée. La key remonte le chat à chaque changement de statut */}
        <div className={style.chatColumn}>
          {canChat ? (
            <Chat key={status} orderId={orderId} />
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
