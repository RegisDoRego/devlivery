"use client";
import style from "./open.module.css";
import { useEffect, useState } from "react";
import { getOpenOrders, getAllStacks } from "@/app/lib/api";
import { Orders, Stack } from "@/types/types";
import Link from "next/link";

export default function OpenOrders() {
  const [orders, setOrders] = useState<Orders[]>([]);
  const [stacks, setStacks] = useState<Stack[]>([]);
  const [search, setSearch] = useState("");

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

  const filteredOrders = search
    ? orders.filter((order) => order.stack.id === Number(search))
    : orders;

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
            <p>{order.stack.name}</p>
            <p>Publiée il y a 3 min</p>
            <h4>{order.title}</h4>
            <p>{order.description}</p>
            <p>Léa M. ·⭐ 4,8 comme cliente</p>
            <div className={style.progress}></div>{" "}
            <p>Etape 1 sur 4 · A la recherche d'un développeur</p>
            <Link href={`/orders/${order.id}`}>Voir</Link>
            <button className={style.button}>Me proposer 45 €</button>
          </article>
        ))}
      </div>
    </section>
  );
}
