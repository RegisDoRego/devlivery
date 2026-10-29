import styles from "./home.module.css";
import Hero from "../components/Hero";
import Link from "next/link";
import DevProfile from "../components/DevProfile";

export default function Home() {
  return (
    <div className={styles.page}>
      <Hero />
      <section className={styles.main}>
        <section className={styles.fonctioning}>
          <h2 className={styles.title}>Comment ça marche</h2>

       <ol className={styles.tracking}>
        <li><span className={styles.tracker}>1</span><span className={styles.emdash}></span>À la recherche d'un développeur</li>
        <li><span className={styles.tracker}>2</span><span className={styles.emdash}></span>En cours</li>
        <li><span className={styles.tracker}>3</span><span className={styles.emdash}></span>Terminée, à valider</li>
        <li><span className={styles.tracker}>4</span>Clôturée et payée</li>
      </ol>

        <div className={styles.cards}>
          <div className={styles.directCard}>
            <p className={styles.subtitle}>Demande directe</p>
            <p className={styles.cardDescription}>Vous choisissez un développeur</p>
            <p className={styles.step}><span className={styles.stepIcon}>1</span> Choisissez un développeur disponible: vous voyez son tarif.</p>
            <p className={styles.step}><span className={styles.stepIcon}>2</span> Il accepte dans les 15 min; le tarif est alors réservé sur votre carte</p>
            <p className={styles.step}><span className={styles.stepIcon}>3</span>Vous échangez par messages, puis vous validez: le paiement est encaissé.</p>
          </div>

          <div className={styles.openCard}>
            <p className={styles.subtitle}>Commande ouverte</p>
            <p className={styles.cardDescription}>Les développeurs se proposent</p>
            <p className={styles.step}><span className={styles.stepIcon}>1</span> Décrivez votre problème et publiez-le.</p>
            <p className={styles.step}><span className={styles.stepIcon}>2</span> Les développeurs disponibles se proposent, chacun avec son tarif; vous choisissez.</p>
            <p className={styles.step}><span className={styles.stepIcon}>3</span> Vous échangez par messages, puis vous validez: le paiement est encaissé.</p>
          </div>
        </div>
      </section>

      </section>
       <div className={styles.devdispo}> 
            <h2 className={styles.title}>Développeurs disponibles</h2>
            <div className={styles.devDispo}>
               <Link className={styles.seeMore} href="/TODO">Voir plus</Link>
              <ul className={styles.devList}>
                <li><DevProfile /></li>
                <li><DevProfile /></li>
                <li><DevProfile /></li>
                <li><DevProfile /></li>
              </ul>
            </div> 

            
          </div>
    </div>
  );
}
