import Link from "next/link";
import style from "./orders.module.css";
import OrderForm from "../components/OrderForm/OrderForm";

export default function NewOrderPage() {
  return (
    <section className={style.page}>
      <div>
        <Link className={style.cancel} href="/">
          ← Retour
        </Link>
        <h1>Nouvelle commande</h1>
      </div>

      <div className={style.card}>
        <h3>Ce qui se passe ensuite</h3>
        <ol className={style.tracking}>
          <li>
            <span className={style.tracker}>1</span>
            <span className={style.emdash}></span>À la recherche d'un
            développeur
          </li>
          <li>
            <span className={style.tracker}>2</span>
            <span className={style.emdash}></span>En cours
          </li>
          <li>
            <span className={style.tracker}>3</span>
            <span className={style.emdash}></span>Terminée, à valider
          </li>
          <li>
            <span className={style.tracker}>4</span>Clôturée et payée
          </li>
        </ol>
      </div>

      <div className={style.card}>
        <OrderForm />
      </div>
    </section>
  );
}