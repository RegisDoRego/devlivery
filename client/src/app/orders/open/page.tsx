import style from "./open.module.css";

export default function openOrders() {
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
          <select id="stack" name="stack" className={style.stackChoice}>
            <option value="">Toutes les stacks</option>
            <option value="">React</option>
            <option value="">NodeJS</option>
            <option value="">Typescript</option>
          </select>
          <p>6 commandes</p>
          <button>Effacer le filtre</button>

          <p>Mise à jour automatique toutes les 10 s</p>
        </form>
      </div>
      <div className={style.orderList}>
        <article className={style.orderCard}>
          <p>React</p>
          <p>Publiée il y a 3 min</p>
          <h4>Mon useEffect boucle à l'infini</h4>
          <p>
            Le composant se ré-affiche sans arrêt dès que je mets à jour le
            state du formulaire.
          </p>
          <p>Léa M. ·⭐ 4,8 comme cliente</p>
          <div className={style.progress}></div>{" "}
          <p>Etape 1 sur 4 · A la recherche d'un développeur</p>
          <button className={style.button}>Me proposer 45 €</button>
        </article>
        <article className={style.orderCard}>
          <p>NodeJS</p>
          <p>Publiée il y a 20 min</p>
          <h4>Ma requête SQL met 8 secondes à répondre</h4>
          <p>
            Une jointure sur trois tables ralentit toute la page de liste des
            produits.
          </p>
          <div className={style.progress}></div> <p>Etape 2 sur 4 · En cours</p>
          <p className={style.takenButton}>Cette commande vient d'être prise</p>
        </article>
      </div>
    </section>
  );
}
