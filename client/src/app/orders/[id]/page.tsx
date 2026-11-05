"use client";

import { useParams } from "next/navigation";
import Chat from "../../components/Chat/Chat";

export default function OrderPage() {
  const { id } = useParams<{ id: string }>();
  const orderId = Number(id);

  if (!Number.isInteger(orderId) || orderId <= 0) {
    return <p>Commande introuvable</p>;
  }

  return (
    <main>
      <h1>Commande n°{orderId}</h1>
      <Chat orderId={orderId} />
    </main>
  );
}
