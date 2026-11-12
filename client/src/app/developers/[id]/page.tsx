import { notFound } from "next/navigation";
import Link from "next/link";
import style from "@/app/orders/orders.module.css";
import OrderForm from "@/app/components/OrderForm/OrderForm";

// Demande directe : /developers/5 → formulaire de commande adressé au développeur n°5
export default async function DirectOrderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const developerId = Number(id);

  // /developers/abc ou /developers/-3 : l'adresse n'est pas valide → page 404
  if (!Number.isInteger(developerId) || developerId <= 0) {
    notFound();
  }

  return (
    <section className={style.page}>
      <div>
        <Link className={style.cancel} href="/developers">
          ← Retour aux développeurs
        </Link>
        <h1>Proposer une commande</h1>
      </div>

      <div className={style.card}>
        <OrderForm developerId={developerId} />
      </div>
    </section>
  );
}