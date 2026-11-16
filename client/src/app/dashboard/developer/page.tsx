"use client";

import style from "../developer/developer.module.css";
import Link from "next/link";
import { socket } from "@/app/lib/socket";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  getMyDeveloperOrders,
  acceptDirectOffer,
  declineDirectOffer,
} from "@/app/lib/api";
import { formatPrice, formatStatus } from "@/app/lib/format";
import type { DeveloperOrder, OrderStatus } from "@/types/types";
import UserWelcomeTitle from "@/app/components/UserWelcomeTitle/UserWelcomeTitle";
        
function statusClass(status: OrderStatus) {
  if (status === "in_progress") return style.inProgress;
  if (status === "closed") return style.closed;
  if (status === "cancelled") return style.cancelled;
  return style.toValidate;
}

// Même présentation que côté client : titre, technologie et personne concernée.
function OrderInfo({ order }: { order: DeveloperOrder }) {
  return (
    <div className={style.orderInfo}>
      <p className={style.orderTitle}>{order.title}</p>
      <ul className={style.meta}>
        <li className={style.tag}>{order.stack.name}</li>
        <li className={style.client}>
          <span className={style.avatar} aria-hidden="true">
            {order.client.name.charAt(0).toUpperCase()}
          </span>
          <span className={style.clientLabel}>Client</span>
          <strong>{order.client.name}</strong>
        </li>
      </ul>
    </div>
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

    // S'abonner avant le chargement pour ne pas manquer un changement.
    socket.on("order:updated", load);
    socket.on("connect", load);
    window.addEventListener("focus", load);
    load();
    return () => {
      socket.off("order:updated", load);
      socket.off("connect", load);
      window.removeEventListener("focus", load);
    };
  }, []);

  // Répondre à la demande directe d'un client.

  async function answer(
    orderId: number,
    proposalId: number,
    choice: "accept" | "decline",
  ) {
    setBusy(true);
    setAnswerError("");
    try {
      if (choice === "accept") {
        await acceptDirectOffer(proposalId);
        router.push(`/orders/${orderId}`); // la commande démarre : on va sur sa page
        return;
      }
      await declineDirectOffer(proposalId);
      // Retirée tout de suite ; les autres onglets sont prévenus par socket.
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
  const followed = myOrders.filter(
    (order) =>
      order.status === "in_progress" || order.status === "awaiting_validation",
  );

  const history = myOrders.filter((order) => order.status === "closed");

  return (
    <>
      <div className={style.header}>
        <h1 className={style.pageTitle}>
          <span className={style.emdash} aria-hidden="true">
            —
          </span>
          Mon dashboard
          <span className={style.emdash} aria-hidden="true">
            —
          </span>
        </h1>
        <p>Consultez les demandes reçues et suivez vos commandes.</p>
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
                    <OrderInfo order={order} />
                    <span className={`${style.status} ${style.toValidate}`}>
                      En attente de votre réponse
                    </span>
                    <div className={style.actions}>
                      <Link
                        href={`/orders/${order.id}`}
                        className={style.detailsLink}
                      >
                        Voir la commande
                      </Link>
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
                    </div>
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
                    <OrderInfo order={order} />
                    <span className={`${style.status} ${style.searching}`}>
                      En attente du client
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
            <p>Aucune commande à suivre.</p>
          ) : (
            <ul className={style.orderList}>
              {followed.map((order) => (
                <li className={style.order} key={order.id}>
                  <OrderInfo order={order} />
                  <span
                    className={`${style.status} ${statusClass(order.status)}`}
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
        <section className={style.orders} aria-labelledby="history-title">
          <div className={style.ordersHeader}>
            <h2 id="history-title">Historique</h2>
          </div>

          {history.length === 0 ? (
            <p>Aucune mission terminée pour le moment.</p>
          ) : (
            <ul className={style.orderList}>
              {history.map((order) => (
                <li className={style.order} key={order.id}>
                  <div className={style.orderInfo}>
                    <p className={style.orderTitle}>{order.title}</p>
                    <p className={style.orderData}>
                      {order.client.name} · {order.stack.name}
                    </p>
                  </div>

                  <span className={`${style.status} ${style.completed}`}>
                    Mission terminée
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
