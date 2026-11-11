"use client";

import style from "../client/client.module.css";
import Link from "next/link";
import { useState, useEffect } from "react";
import { getMyClientOrders } from "@/app/lib/api";
import { formatPrice, formatStatus } from "@/app/lib/format";
import type { ClientOrder, OrderStatus } from "@/types/types";
import UserWelcomeTitle from "@/app/components/UserWelcomeTitle/UserWelcomeTitle";
// Couleur du badge selon le statut (les commandes clôturées ou annulées ne sont pas affichées ici)
function statusClass(status: OrderStatus) {
  if (status === "searching") return style.searching;
  if (status === "in_progress") return style.inProgress;
  return style.toValidate;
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

    load();
    // Mise à jour toutes les 10 s : nouvelles candidatures, changements de statut
    const timer = setInterval(load, 10000);
    return () => clearInterval(timer); // arrête le minuteur quand on quitte la page
  }, []);

  // Commandes en cours seulement : les clôturées et annulées vont dans l'historique
  const current = orders?.filter(
    (order) => order.status !== "closed" && order.status !== "cancelled",
  );

  return (
    <>
      <UserWelcomeTitle />

      <div className={style.header}>
        <p>
          Une commande attend votre intervention: Validez-là pour procéder au
          paiement
        </p>
        <h1>Mes commandes en cours</h1>
      </div>

      <div className={style.header}>
        <p>Mise à jour automatique toutes les 10 s</p>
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
      {(current || !error) && (
        <div className={style.wrapper}>
          <section className={style.orders} aria-label="Mes commandes en cours">
            {!current ? (
              <p>Chargement…</p>
            ) : current.length === 0 ? (
              <p>
                Aucune commande en cours.{" "}
                <Link href="/developers">Choisissez un développeur</Link> ou{" "}
                <Link href="/orders">publiez une commande pour tous</Link>.
              </p>
            ) : (
              <ul className={style.orderList}>
                {current.map((order) => {
                  const developer = order.developer?.user;
                  return (
                    <li className={style.order} key={order.id}>
                      <div className={style.orderInfo}>
                        <p className={style.orderTitle}>{order.title}</p>
                        <p className={style.orderData}>
                          {order.stack.name} · Déposée le{" "}
                          {new Date(order.createdAt).toLocaleDateString(
                            "fr-FR",
                          )}
                          {/* Jamais le nom complet : « Karim D. » */}
                          {developer &&
                            ` · Développeur : ${developer.firstname} ${developer.lastname[0]}.`}
                        </p>
                      </div>
                      <span
                        className={`${style.status} ${statusClass(order.status)}`}
                      >
                        {formatStatus(order.status)}
                      </span>
                      {order.status === "searching" &&
                        order._count.proposals > 0 && (
                          <span className={`${style.status} ${style.paid}`}>
                            {order._count.proposals} candidature(s) à examiner
                          </span>
                        )}
                      {order.price && (
                        <span className={style.price}>
                          {formatPrice(order.price)} €
                        </span>
                      )}
                      <Link
                        href={`/orders/${order.id}`}
                        className={style.action}
                      >
                        Voir
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      )}
    </>
  );
}
