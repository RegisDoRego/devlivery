"use client";

import Link from "next/link";
import style from "./orders.module.css";

export default function NewOrderPage() {
  return (
    <section className={style.page}>
      <div>
        <Link href="/">← Retour</Link>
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
        <form className={style.form}>
          <label htmlFor="title">Titre</label>
          <input
            id="title"
            name="title"
            defaultValue=""
            placeholder="Titre de la commande"
          />
          <label htmlFor="description">Description</label>
          <textarea
            id="description"
            name="description"
            defaultValue=""
            cols={50}
            rows={10}
            placeholder="Décrivez le problème"
          ></textarea>
          <label>Stack concernée</label>
          <select>
            <option value="">Choisir une stack</option>
            <option>Typescript</option>
            <option>NodeJS</option>
            <option>React</option>
          </select>
          <p>
            Commande ouverte : les développeurs disponibles se proposent et vos
            choisissez. Vous préférez un développeur précis ?{" "}
            <Link href="/developers">Voir les développeurs disponibles</Link>
          </p>
          <div className={style.conditions}>
            <h3>Prix et délais</h3>
            <p>
              Chaque développeur fixe son tarif ; vous voyez le prix avant de
              choisir. Faute de développeur retenu dans l'heure, la commande est
              annulée et rien n'est débité. Le paiement n'a lieu qu'à la fin,
              après validation. Première commande : vous enregistrez votre carte
              sur la page sécurisée de Stripe (aucun débit).
            </p>
          </div>
          <div className={style.buttons}>
            <button className={style.publish} type="submit">
              Publier la commande
            </button>
            <button className={style.cancel} type="submit">
              Annuler
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
