"use client";
import style from "./dev.module.css";
import OrderForm from "@/app/components/OrderForm/OrderForm";
import { Devs } from "@/types/types";
import { getDevById } from "@/app/lib/api";
import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";

// useParams() n'est connu qu'à la requête : sans Suspense, le build de production échoue sur cette route dynamique
export default function ViewDev() {
  return (
    <Suspense fallback={null}>
      <DevContent />
    </Suspense>
  );
}

function DevContent() {
  const { id } = useParams<{ id: string }>();
  const [dev, setDev] = useState<Devs | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadDev() {
      try {
        const response = await getDevById(Number(id));
        setDev(response);
      } catch {
        setError("Développeur introuvable");
      }
    }
    loadDev();
  }, [id]);

  if (error) return <p>{error}</p>;
  if (!dev) return <p>Chargement…</p>;

  const { firstname, lastname } = dev.user;

  return (
    <section className={style.devBoard}>
      <h1>Profil développeur</h1>
      <article className={style.orderCard}>
        <h3>
          {firstname} {lastname.charAt(0)}.
        </h3>
        {dev.stacks.map(({ stack }) => (
          <p key={stack.id}>{stack.name}</p>
        ))}
        <p>
          Spécialités : {dev.specialities.map((s) => s.speciality).join(" / ")}
        </p>
        <p>Tarif horaire : {Number(dev.priceHour)} €</p>
        <p>Note moyenne ·⭐ 4,8</p>
      </article>
      <section className={style.orderCard}>
        <h2>Proposer une commande</h2>
        {dev.availability === "available" ? (
          <OrderForm key={dev.id} developerId={dev.id} />
        ) : (
          <p>Ce développeur est actuellement indisponible.</p>
        )}
      </section>
    </section>
  );
}
