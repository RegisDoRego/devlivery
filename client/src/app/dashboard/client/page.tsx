"use client";

import style from "../client/client.module.css";
import Link from "next/link";
import { socket } from "@/app/lib/socket";
import { useState, useEffect } from "react";
import { getMyClientOrders } from "@/app/lib/api";
import { formatStatus } from "@/app/lib/format";
import type { ClientOrder, OrderStatus } from "@/types/types";

// Couleur de la pastille selon le statut (le libellé est toujours affiché aussi)
function statusClass(status: OrderStatus) {
  if (status === "searching") return style.searching;
  if (status === "awaiting_validation") return style.toValidate;
  if (status === "in_progress") return style.inProgress;
  if (status === "closed") return style.closed;
  return style.cancelled;
}

// Une commande en attente ou en cours : titre, date, techno, développeur, statut, action.
// Pas de tarif ici : il est affiché sur la page de la commande.
function OrderItem({ order }: { order: ClientOrder }) {
  const developer = order.developer?.user;
  // Demande directe dont le paiement a été abandonné
  const isUnpaid =
    order.status === "searching" && !order.isOpen && !order.payment;

  return (
    <li className={style.order}>
      <div className={style.orderInfo}>
        <div className={style.orderHead}>
          <p className={style.orderTitle}>{order.title}</p>
          <span className={style.date}>
            Déposée le {new Date(order.createdAt).toLocaleDateString("fr-FR")}
          </span>
        </div>
        <ul className={style.meta}>
          <li className={style.tag}>{order.stack.name}</li>
          {/* Jamais le nom complet : « Karim D. » */}
          {developer && (
            <li className={style.dev}>
              <span className={style.avatar} aria-hidden="true">
                {developer.firstname[0].toUpperCase()}
              </span>
              <span className={style.devLabel}>Développeur</span>
              <strong>
                {developer.firstname} {developer.lastname[0]}.
              </strong>
            </li>
          )}
        </ul>
      </div>
      <span className={`${style.status} ${statusClass(order.status)}`}>
        {isUnpaid ? "Paiement à finaliser" : formatStatus(order.status)}
      </span>
      {order.status === "searching" && order._count.proposals > 0 && (
        <span className={`${style.status} ${style.paid}`}>
          {order._count.proposals} candidature(s) à examiner
        </span>
      )}
      <Link href={`/orders/${order.id}`} className={style.action}>
        {isUnpaid
          ? "Payer"
          : order.status === "awaiting_validation"
            ? "Confirmer"
            : "Voir"}
      </Link>
    </li>
  );
}

export default function DashboardClient() {
  const [orders, setOrders] = useState<ClientOrder[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    function load() {
      getMyClientOrders()
        .then((mine) => {
          setOrders(mine);
          setError("");
        })
        .catch(() => setError("Impossible de charger vos commandes."));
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

  // Trois groupes selon le statut :
  // en attente = attend une réponse (d'un développeur ou la validation du client)
  const list = orders ?? [];
  const pending = list.filter(
    (order) =>
      order.status === "searching" || order.status === "awaiting_validation",
  );
  const current = list.filter((order) => order.status === "in_progress");
  const history = list.filter(
    (order) => order.status === "closed" || order.status === "cancelled",
  );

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
        <p>
          Consultez vos commandes et validez le travail terminé pour les
          clôturer.
        </p>
        <Link href="/orders" className={style.postOrder}>
          Déposer une commande
        </Link>
      </div>

      {error && (
        <p role="alert" className={style.alert}>
          {error}
        </p>
      )}

      {/* Rien à afficher sous le message d'erreur si le premier chargement a échoué */}
      {(orders || !error) && (
        <div className={style.wrapper}>
          {!orders ? (
            <section className={style.orders}>
              <p>Chargement…</p>
            </section>
          ) : (
            <>
              {pending.length > 0 && (
                <section
                  className={style.orders}
                  aria-label="Commandes en attente"
                >
                  <h2 className={style.sectionTitle}>Commandes en attente</h2>
                  <ul className={style.orderList}>
                    {pending.map((order) => (
                      <OrderItem key={order.id} order={order} />
                    ))}
                  </ul>
                </section>
              )}

              <section
                className={style.orders}
                aria-label="Mes commandes en cours"
              >
                <h2 className={style.sectionTitle}>Mes commandes en cours</h2>
                {current.length === 0 ? (
                  <p>
                    Aucune commande en cours.{" "}
                    <Link href="/developers">Choisissez un développeur</Link> ou{" "}
                    <Link href="/orders">publiez une commande pour tous</Link>.
                  </p>
                ) : (
                  <ul className={style.orderList}>
                    {current.map((order) => (
                      <OrderItem key={order.id} order={order} />
                    ))}
                  </ul>
                )}
              </section>

              {history.length > 0 && (
                <section
                  className={style.orders}
                  aria-label="Historique des commandes"
                >
                  <h2 className={style.sectionTitle}>Historique</h2>
                  <ul className={style.orderList}>
                    {history.map((order) => (
                      <li key={order.id} className={style.order}>
                        <div className={style.orderInfo}>
                          <Link
                            href={`/orders/${order.id}`}
                            className={style.historyLink}
                          >
                            {order.title}
                          </Link>
                          {order.status === "cancelled" &&
                            order.cancelReason === "no_developer" && (
                              <p className={style.orderData}>
                                Le développeur a refusé la proposition.
                              </p>
                            )}
                        </div>
                        <span
                          className={`${style.status} ${statusClass(order.status)}`}
                        >
                          {formatStatus(order.status)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </>
          )}
        </div>
      )}
    </>
  );
}
