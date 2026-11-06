"use client";

import { Suspense } from "react";
import { useParams } from "next/navigation";
import Chat from "../../components/Chat/Chat";

export default function OrderPage() {
  // useParams() is only known at request time: it must sit under a Suspense boundary to build
  return (
    <Suspense fallback={null}>
      <OrderContent />
    </Suspense>
  );
}

function OrderContent() {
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
