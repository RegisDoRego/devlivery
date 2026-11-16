import type { Metadata } from "next";
import Link from "next/link";
// Même mise en page que les mentions légales : on réutilise leur fichier CSS
import style from "../legal.module.css";

// Page publique et statique : composant serveur, avec ses métadonnées pour le SEO
export const metadata: Metadata = {
  title: "Politique de confidentialité et cookies",
  description:
    "Quelles données DevLivery collecte, pourquoi, combien de temps, avec qui elles sont partagées, et comment exercer vos droits.",
};

export default function PrivacyPage() {
  return (
    <article className={style.page} aria-labelledby="privacy-title">
      <header className={style.intro}>
        <h1 id="privacy-title" className={style.title}>
          Politique de confidentialité et cookies
        </h1>
        <p className={style.updated}>Dernière mise à jour : 10 novembre 2026</p>
        <p className={style.lead}>
          Sur DevLivery, aucune coordonnée n&apos;est jamais affichée à
          l&apos;autre partie. Nous appliquons la même discrétion à vos données
          : nous ne collectons que ce qui est nécessaire pour vous mettre en
          relation, et rien de plus.
        </p>
      </header>

      <section className={style.section} aria-labelledby="privacy-controller">
        <h2 id="privacy-controller">Qui est responsable de vos données ?</h2>
        <p>
          DevLivery est un projet pédagogique réalisé par une équipe de quatre
          apprenants de la formation Concepteur Développeur d&apos;Applications
          d&apos;O&apos;clock (voir les{" "}
          <Link href="/legals">mentions légales</Link>). L&apos;équipe projet
          est responsable du traitement de vos données.
        </p>
      </section>

      <section className={style.section} aria-labelledby="privacy-data">
        <h2 id="privacy-data">
          Quelles données collectons-nous, et pourquoi ?
        </h2>
        <div className={style.tableWrapper}>
          {/* Respect des standards d'accessibilité du Web pour la lecture du tableau par un mal voyant  -  */}
          {/* L'utilisation de <caption>, <thread> et <th> indique le titre du tableau, ses entetes de colonnes et les cellules */}
          <table className={style.table}>
            <caption>Données collectées et usage</caption>
            <thead>
              <tr>
                <th scope="col">Données</th>
                <th scope="col">À quoi elles servent</th>
                <th scope="col">Base légale</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Prénom, nom, adresse e-mail, mot de passe</td>
                <td>
                  Créer votre compte et vous connecter. Les autres membres ne
                  voient que « Prénom N. » ; votre e-mail n&apos;est jamais
                  affiché.
                </td>
                <td>Exécution du service</td>
              </tr>
              <tr>
                <td>
                  Profil développeur : stacks, spécialités, tarif horaire,
                  disponibilité
                </td>
                <td>
                  Vous présenter aux clients et vous proposer des commandes
                </td>
                <td>Exécution du service</td>
              </tr>
              <tr>
                <td>Commandes, propositions, messages, notes</td>
                <td>
                  Réaliser les commandes, échanger avec l&apos;autre partie,
                  tenir votre historique
                </td>
                <td>Exécution du service</td>
              </tr>

              <tr>
                <td>Données techniques (tentatives de connexion)</td>
                <td>Protéger les comptes contre les tentatives de piratage</td>
                <td>Intérêt légitime (sécurité)</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          Nous ne faisons <strong>ni publicité, ni revente</strong>. Vos données
          ne servent qu&apos;à faire fonctionner DevLivery.
        </p>
      </section>

      <section className={style.section} aria-labelledby="privacy-recipients">
        <h2 id="privacy-recipients">Avec qui sont-elles partagées ?</h2>
        <ul>
          <li>
            <strong>L&apos;autre partie d&apos;une commande</strong> :
            uniquement votre prénom, l&apos;initiale de votre nom et les
            messages échangés dans la commande.
          </li>

          <li>
            <strong>Notre hébergeur</strong>, qui stocke la base de données sur
            un serveur sécurisé.
          </li>
        </ul>
      </section>

      <section className={style.section} aria-labelledby="privacy-retention">
        <h2 id="privacy-retention">Combien de temps les conservons-nous ?</h2>
        <ul>
          <li>
            <strong>Votre compte et votre profil</strong> : tant que votre
            compte existe.
          </li>
          <li>
            <strong>Vos commandes, messages et notes</strong> : tant que votre
            compte existe, pour que vous gardez votre historique.
          </li>
          <li>
            <strong>Le cookie de session</strong> : jusqu&apos;à votre
            déconnexion ou la fin de la session.
          </li>
        </ul>
        <p>
          DevLivery étant un projet de démonstration, l&apos;équipe se réserve
          la possibilité de réinitialiser la base de données à la fin du projet.
        </p>
      </section>

      <section className={style.section} aria-labelledby="privacy-cookies">
        <h2 id="privacy-cookies">Cookies</h2>
        <p>DevLivery n&apos;utilise aucun cookie publicitaire.</p>
        <div className={style.tableWrapper}></div>
        <p>
          Ce cookie est <strong>strictement nécessaire</strong> au
          fonctionnement du site : il est dispensé de consentement, c&apos;est
          pourquoi aucun bandeau ne vous est présenté. Si vous le bloquez dans
          votre navigateur, vous ne pourrez plus vous connecter.
        </p>
      </section>

      <section className={style.section} aria-labelledby="privacy-rights">
        <h2 id="privacy-rights">Vos droits</h2>
        <p>Conformément au RGPD, vous pouvez à tout moment :</p>
        <ul>
          <li>accéder à vos données et en obtenir une copie ;</li>
          <li>les faire rectifier ou supprimer ;</li>
          <li>vous opposer à leur traitement ou en demander la limitation ;</li>
          <li>récupérer vos données dans un format lisible (portabilité).</li>
        </ul>
        <p>
          La suppression du compte se fait pour l&apos;instant sur simple
          demande auprès de l&apos;équipe. Nous vous répondons dans un délai
          d&apos;un mois.
        </p>
        <p>
          Si vous estimez que vos droits ne sont pas respectés, vous pouvez
          adresser une réclamation à la{" "}
          <a
            href="https://www.cnil.fr/"
            target="_blank"
            rel="noopener noreferrer"
          >
            CNIL
          </a>
          .
        </p>
        <p className={style.wink}>
          {
            "// Aucune donnée n'a été maltraitée pendant le développement de ce site."
          }
        </p>
      </section>
    </article>
  );
}
