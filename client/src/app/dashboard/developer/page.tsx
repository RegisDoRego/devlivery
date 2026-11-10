"use client";

import style from "../developer/developer.module.css";
import Link from "next/link";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  getMyDeveloperOrders,
  acceptProposal,
  declineProposal,
} from "@/app/lib/api";
import { formatPrice, formatStatus } from "@/app/lib/format";
import type { DeveloperOrder } from "@/types/types";
import UserWelcomeTitle from "@/app/components/UserWelcomeTitle/UserWelcomeTitle";
// Temps restant avant expiration, en minutes (arrondi au-dessus, jamais négatif)
function minutesLeft(expiresAt: string) {
  return Math.max(
    0,
    Math.ceil((new Date(expiresAt).getTime() - Date.now()) / 60000),
  );
}

export default function DashboardDeveloperPage() {
  const [myOrders, setMyOrders] = useState<DeveloperOrder[]>([]);
  const [error, setError] = useState("");
  const [answerError, setAnswerError] = useState("");
  const [busy, setBusy] = useState(false); // désactive les boutons pendant l'appel
  const router = useRouter();

  useEffect(() => {
    function load() {
      getMyDeveloperOrders()
        .then((mine) => {
          setMyOrders(mine);
          setError("");
        })
        .catch(() => setError("Impossible de charger le tableau de bord."));
    }

    load();
    // Mise à jour toutes les 10 s : nouvelles demandes, délais qui avancent
    const timer = setInterval(load, 10000);
    return () => clearInterval(timer); // arrête le minuteur quand on quitte la page
  }, []);

  // Répondre à la demande directe d'un client.
  // ⚠️ À brancher côté API : aujourd'hui /proposals/:id/accept|decline n'acceptent que le client
  // propriétaire de la commande (le développeur reçoit une 403, affichée dans answerError).
  async function answer(
    orderId: number,
    proposalId: number,
    choice: "accept" | "decline",
  ) {
    setBusy(true);
    setAnswerError("");
    try {
      if (choice === "accept") {
        await acceptProposal(proposalId);
        router.push(`/orders/${orderId}`); // la commande démarre : on va sur sa page
        return;
      }
      await declineProposal(proposalId);
      // Retirée tout de suite ; le prochain rechargement (10 s) confirme
      setMyOrders((previous) =>
        previous.filter((order) => order.id !== orderId),
      );
    } catch (err) {
      setAnswerError(
        err instanceof Error ? err.message : "Réponse impossible, réessayez.",
      );
    } finally {
      setBusy(false);
    }
  }

  // Une commande "searching" n'a ici qu'une proposition : la sienne, ou la demande d'un client
  const requests = myOrders.filter(
    (order) =>
      order.status === "searching" &&
      order.pendingProposals[0]?.initiatedBy === "client",
  );
  const applications = myOrders.filter(
    (order) =>
      order.status === "searching" &&
      order.pendingProposals[0]?.initiatedBy === "developer",
  );
  const followed = myOrders.filter((order) => order.status !== "searching");

  return (
    <>
      <UserWelcomeTitle />

      <div className={style.header}>
        <p>
          Une demande directe attend votre réponse: acceptez là avant la fin du
          délai.
        </p>
        <h1>Tableau de bord</h1>
      </div>

      <div className={style.header}>
        <p>Mise à jour automatique toutes les 10 s</p>
        <Link href="/orders/open" className={style.postOrder}>
          Voir les commandes disponibles
        </Link>
      </div>

      {error && (
        <p role="alert" className={style.alert}>
          {error}
        </p>
      )}

      <div className={style.wrapper}>
        <section className={style.orders} aria-labelledby="requests-title">
          <div className={style.ordersHeader}>
            <h2 id="requests-title">Demandes reçues</h2>
          </div>

          {answerError && (
            <p role="alert" className={style.answerError}>
              {answerError}
            </p>
          )}

          {requests.length === 0 ? (
            <p>
              Aucune demande en attente. Restez disponible pour en recevoir.
            </p>
          ) : (
            <ul className={style.orderList}>
              {requests.map((order) => {
                // Vérification : la liste "requests" n'a que des commandes avec une proposition
                const proposal = order.pendingProposals[0];
                if (!proposal) return null;
                return (
                  <li className={style.order} key={order.id}>
                    <div className={style.orderInfo}>
                      <p className={style.orderTitle}>{order.title}</p>
                      <p className={style.orderData}>
                        {order.client.name} · {order.stack.name}
                      </p>
                    </div>
                    <span className={`${style.status} ${style.toValidate}`}>
                      Répondre avant {minutesLeft(proposal.expiresAt)} min
                    </span>
                    <Link href={`/orders/${order.id}`}>Voir la commande</Link>
                    <button
                      type="button"
                      className={style.actionAccept}
                      disabled={busy}
                      onClick={() => answer(order.id, proposal.id, "accept")}
                    >
                      Accepter · {formatPrice(proposal.priceHour)} € / h
                    </button>
                    <button
                      type="button"
                      className={style.actionRefuse}
                      disabled={busy}
                      onClick={() => answer(order.id, proposal.id, "decline")}
                    >
                      Refuser
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className={style.orders} aria-labelledby="applications-title">
          <div className={style.ordersHeader}>
            <h2 id="applications-title">Mes candidatures</h2>
          </div>

          {applications.length === 0 ? (
            <p>
              Aucune candidature en attente.{" "}
              <Link href="/orders/open">Proposez-vous sur une commande</Link>.
            </p>
          ) : (
            <ul className={style.orderList}>
              {applications.map((order) => {
                const proposal = order.pendingProposals[0];
                if (!proposal) return null;
                return (
                  <li className={style.order} key={order.id}>
                    <div className={style.orderInfo}>
                      <p className={style.orderTitle}>{order.title}</p>
                      <p className={style.orderData}>
                        {order.client.name} · {order.stack.name}
                      </p>
                    </div>
                    <span className={`${style.status} ${style.searching}`}>
                      Le client a {minutesLeft(proposal.expiresAt)} min
                    </span>
                    <Link href={`/orders/${order.id}`} className={style.action}>
                      Voir
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className={style.orders} aria-labelledby="followed-title">
          <div className={style.ordersHeader}>
            <h2 id="followed-title">Commandes à suivre</h2>
          </div>

          {followed.length === 0 ? (
            <p>Aucune commande en cours.</p>
          ) : (
            <ul className={style.orderList}>
              {followed.map((order) => (
                <li className={style.order} key={order.id}>
                  <div className={style.orderInfo}>
                    <p className={style.orderTitle}>{order.title}</p>
                    <p className={style.orderData}>
                      {order.client.name} · {order.stack.name}
                    </p>
                  </div>
                  <span
                    className={`${style.status} ${order.status === "in_progress" ? style.inProgress : style.toValidate}`}
                  >
                    {formatStatus(order.status)}
                  </span>
                  <Link href={`/orders/${order.id}`} className={style.action}>
                    Voir
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
