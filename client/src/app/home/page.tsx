import styles from "./home.module.css";
import Hero from "../components/Hero";

export default function Home() {
  return (
    <div className={styles.page}>
      <Hero />
      <section className={styles.main}>
        <section className={styles.fonctioning}>
          <h2 className={styles.title}>Comment ça marche</h2>
        {/* <p className={style.tracking}>1<span className={style.emdash}>———————</span>2<span className={style.emdash}>———————</span>3<span className={style.emdash}>———————</span>4</p> */}

        <div className={styles.cards}>
          <div className={styles.directCard}>
            <p className={styles.subtitle}>Demande directe</p>
            <p className={styles.step}>Vous choisissez un développeur</p>
            <p className={styles.step}><span className={styles.stepIcon}>1</span> Choisissez un développeur disponible: vous voyez son tarif.</p>
            <p className={styles.step}><span className={styles.stepIcon}>2</span> Il accepte dans les 15 min; le tarif est alors réservé sur votre carte</p>
            <p className={styles.step}><span className={styles.stepIcon}>3</span>Vous échangez par messages, puis vous validez: le paiement est encaissé.</p>
          </div>

          <div className={styles.openCard}>
            <p className={styles.subtitle}>Commande ouverte</p>
            <p className={styles.step}>Les développeurs se proposent</p>
            <p className={styles.step}><span className={styles.stepIcon}>1</span> Décrivez votre problème et publiez-le.</p>
            <p className={styles.step}><span className={styles.stepIcon}>2</span> Les développeurs disponibles se proposent, chacun avec son tarif; vous choisissez.</p>
            <p className={styles.step}><span className={styles.stepIcon}>3</span> Vous échangez par messages, puis vous validez: le paiement est encaissé.</p>
          </div>
        </div>

        

         
        </section>
</section>


       <div className={styles.devdispo}> 
            <h2>Développeurs disponibles</h2>
            {/* TODO CARTES DEVS */}

            <p>MIAOUOUUU</p>
          </div>
    </div>
  );
}
