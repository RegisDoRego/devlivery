"use client";
import style from "./open.module.css";
import { useEffect, useState } from "react";
import { getOpenOrders, getAllStacks, proposeOnOrder } from "@/app/lib/api";
import { Orders, Stack } from "@/types/types";
import Link from "next/link";
import { socket } from "@/app/lib/socket";
import { getAuthenticatedUser } from "@/app/lib/auth";

export default function OpenOrders() {
  const [orders, setOrders] = useState<Orders[]>([]);
  const [stacks, setStacks] = useState<Stack[]>([]);
  const [search, setSearch] = useState("");
  const [priceHour, setPriceHour] = useState<number | null>(null);
  const [sendingId, setSendingId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [isUnavailable, setIsUnavailable] = useState(false);
  const [availabilityOrderId, setAvailabilityOrderId] = useState<number | null>(null);

  useEffect(() => {
    async function loadOrders() {
      try {
        setOrders(await getOpenOrders());
        setError("");
      } catch {
        setError("Impossible de charger les commandes disponibles");
      }
    }
    socket.on("orders:open-updated", loadOrders);
    socket.on("order:updated", loadOrders);
    socket.on("developer:updated", loadOrders);
    socket.on("connect", loadOrders);
    window.addEventListener("focus", loadOrders);
    loadOrders();
    return () => {
      socket.off("orders:open-updated", loadOrders);
      socket.off("order:updated", loadOrders);
      socket.off("developer:updated", loadOrders);
      socket.off("connect", loadOrders);
      window.removeEventListener("focus", loadOrders);
    };
  }, []);

  useEffect(() => {
    async function loadStacks() {
      const data = await getAllStacks();
      setStacks(data);
    }
    loadStacks();
  }, []);

  useEffect(() => {
    function loadUser() {
  getAuthenticatedUser()
    .then((user) => {
      setPriceHour(user.priceHour ?? null);
      setIsUnavailable(user.availability === "unavailable");
      setAvailabilityOrderId(null);
    })
    .catch(() => {
      setPriceHour(null);
      setIsUnavailable(false);
    });
}
    socket.on("developer:updated", loadUser);
    socket.on("connect", loadUser);
    loadUser();
    return () => {
      socket.off("developer:updated", loadUser);
      socket.off("connect", loadUser);
    };
  }, []);

  const filteredOrders = search
    ? orders.filter((order) => order.stack.id === Number(search))
    : orders;

  async function handlePropose(orderId: number) {

    if (isUnavailable) {
      setAvailabilityOrderId(orderId);
      return;
    }
    setAvailabilityOrderId(null);
    setSendingId(orderId);
    setError("");
    try {
      await proposeOnOrder(orderId);
      setOrders((previous) =>
        previous.map((order) =>
          order.id === orderId
            ? { ...order, hasPendingProposal: true, canPropose: false }
            : order,
        ),
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Impossible d'envoyer la proposition",
      );
    } finally {
      setSendingId(null);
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
          tarif, et choisit. Passez disponible pour pouvoir vous proposer.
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

          <p>Mise à jour en direct</p>
        </form>
      </div>
      {error && <p role="alert">{error}</p>}
      <div className={style.orderList}>
        {filteredOrders.map((order) => (
          <article className={style.orderCard} key={order.id}>
            <h4>{order.title}</h4>
            <p>{order.stack.name}</p>
            <p>{order.description}</p>
            <div className={style.progress}></div>{" "}
            <p>Etape 1 sur 4 · A la recherche d'un développeur</p>
            <Link href={`/orders/${order.id}`}>Voir</Link>

            <button
              className={ isUnavailable ? `${style.button} ${style.buttonUnavailable}` : style.button}
              onClick={() => handlePropose(order.id)}
              disabled={
                sendingId !== null ||
                order.hasPendingProposal ||
                (!order.canPropose && !isUnavailable)
              } aria-disabled={isUnavailable}
            >
              {order.hasPendingProposal
                ? "Proposition envoyée"
                : priceHour
                  ? `Me proposer ${priceHour} € / h`
                  : "Me proposer"}
            </button>

            {isUnavailable && availabilityOrderId === order.id && (
              <p role="alert" className={style.unavailableMessage}>
                Vous devez passer en mode disponible pour vous proposer
              </p>
            )}

          </article>
        ))}
      </div>
    </section>
  );
}
