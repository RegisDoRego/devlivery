"use client";
import style from "./open.module.css";
import { useEffect, useState } from "react";
import { getOpenOrders, getAllStacks, proposeOnOrder } from "@/app/lib/api";
import { Orders, Stack } from "@/types/types";
import Link from "next/link";
import { getAuthenticatedUser } from "@/app/lib/auth";

export default function OpenOrders() {
  const [orders, setOrders] = useState<Orders[]>([]);
  const [stacks, setStacks] = useState<Stack[]>([]);
  const [search, setSearch] = useState("");
  const [priceHour, setPriceHour] = useState<string | null>(null);
  const [proposedIds, setProposedIds] = useState<number[]>([]);

  useEffect(() => {
    async function loadOrders() {
      const response = await getOpenOrders();
      setOrders(response);
    }
    loadOrders();
  }, []);

  useEffect(() => {
    async function loadStacks() {
      const data = await getAllStacks();
      setStacks(data);
    }
    loadStacks();
  }, []);

  useEffect(() => {
    getAuthenticatedUser()
      .then((user) => setPriceHour(user.priceHour ?? null))
      .catch(() => setPriceHour(null)); // keep the button usable without a price
  }, []);

  const filteredOrders = search
    ? orders.filter((order) => order.stack.id === Number(search))
    : orders;

  async function handlePropose(orderId: number) {
    try {
      await proposeOnOrder(orderId);
      setProposedIds((previous) => [...previous, orderId]);
    } catch (err) {
      console.error(err);
      // show an error: a message in the card, or a page-level state
    }
  }

  return (
    <section className={style.hero}>
      <div className={style.pitch}>
        <p className={style.motto}>
          <span className={style.emdash}>—</span>Espace développeur
        </p>
        <h1 className={style.title}>Commandes disponibles</h1>
        <p className={style.text}>
          Proposez-vous sur une commande : le client voit votre fiche et votre
          tarif (45 € / h), et choisit. Il a 15 min pour vous répondre ; passé
          ce délai, vous êtes libéré. Passez disponible pour pouvoir vous
          proposer.
        </p>
      </div>
      <div>
        <form className={style.card}>
          <label htmlFor="stack">Stack</label>
          <select
            id="stack"
            name="stack"
            className={style.stackChoice}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          >
            <option value="">Toutes les stacks</option>
            {stacks.map((stack) => (
              <option key={stack.id} value={stack.id}>
                {stack.name}
              </option>
            ))}
          </select>
          <p>{filteredOrders.length} commandes</p>
          <button type="button" onClick={() => setSearch("")}>
            Effacer le filtre
          </button>

          <p>Mise à jour automatique toutes les 10 s</p>
        </form>
      </div>
      <div className={style.orderList}>
        {filteredOrders.map((order) => (
          <article className={style.orderCard} key={order.id}>
            <p>Publiée il y a 3 min</p>
            <h4>{order.title}</h4>
            <p>{order.stack.name}</p>
            <p>{order.description}</p>
            <p>Léa M. ·⭐ 4,8 comme cliente</p>
            <div className={style.progress}></div>{" "}
            <p>Etape 1 sur 4 · A la recherche d'un développeur</p>
            <Link href={`/orders/${order.id}`}>Voir</Link>
            <button
              className={style.button}
              onClick={() => handlePropose(order.id)}
              disabled={proposedIds.includes(order.id)}
            >
              {proposedIds.includes(order.id)
                ? "Proposition envoyée"
                : priceHour
                  ? `Me proposer ${priceHour} € / h`
                  : "Me proposer"}
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}
