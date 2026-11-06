import style from "./view.module.css";

export default function viewOrder() {
  return (
    <section className={style.orderBoard}>
      <h1>Commande</h1>
      <article className={style.orderCard}>
        <h3>Titre de la commande</h3>
        <p>React</p> <p>Publiée il y a 10 min</p>
        <p>
          Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed non
          risus. Suspendisse lectus tortor, dignissim sit amet, adipiscing nec,
          ultricies sed, dolor. Cras elementum ultrices diam. Maecenas ligula
          massa, varius a, semper congue, euismod non, mi. Proin porttitor, orci
          nec nonummy molestie, enim est eleifend mi, non fermentum diam nisl
          sit amet erat. Duis semper. Duis arcu massa, scelerisque vitae,
          consequat in, pretium a, enim. Pellentesque congue. Ut in risus
          volutpat libero pharetra tempor. Cras vestibulum bibendum augue.
          Praesent egestas leo in pede.
        </p>
        <p>Léa M. ·⭐ 4,8 comme cliente</p>
        <div className={style.progress}></div>{" "}
        <p>Etape 1 sur 4 · A la recherche d'un développeur</p>
        <button className={style.button}>Me proposer 45 €</button>
      </article>
      <article></article>
    </section>
  );
}
