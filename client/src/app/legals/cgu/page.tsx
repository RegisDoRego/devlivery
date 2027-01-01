import type { Metadata } from "next";
import Link from "next/link";
import style from "../legal.module.css";

export const metadata: Metadata = {
  title: "CGU / CGV",
  description:
    "Conditions générales d'utilisation et de fonctionnement de DevLivery, plateforme pédagogique de mise en relation entre clients et développeurs.",
};

export default function CguPage() {
  return (
    <article className={style.page} aria-labelledby="cgu-title">
      <header className={style.intro}>
        <h1 id="cgu-title" className={style.title}>
          Conditions générales d'utilisation et de fonctionnement
        </h1>
        <p className={style.updated}>Dernière mise à jour : 13 novembre 2026</p>
        <p className={style.lead}>
          Bienvenue sur DevLivery ! Avant de confier votre bug ou de proposer
          vos compétences, voici quelques règles pour que tout se passe bien.
        </p>
      </header>

      <section className={style.section} aria-labelledby="cgu-purpose">
        <h2 id="cgu-purpose">1. Présentation et objet de DevLivery</h2>
        <p>
          DevLivery est une plateforme développée dans le cadre d'un projet
          pédagogique de fin de formation{" "}
          <strong>Concepteur Développeur d'Applications</strong>, dispensée par
          l'école <strong>O'clock</strong>.
        </p>
        <p>
          Son objectif est de proposer une démonstration de mise en relation
          entre :
        </p>
        <ul>
          <li>
            Des <strong>clients</strong>, qui rencontrent un problème
            informatique et souhaitent obtenir de l'aide.
          </li>
          <li>
            Des <strong>développeurs</strong>, qui souhaitent proposer leurs
            compétences pour répondre à ces demandes.
          </li>
        </ul>
        <p>
          La plateforme permet notamment de créer des commandes, de déposer des
          candidatures, de recevoir des propositions directes et de suivre
          l'avancement des missions.
        </p>
        <p>
          <strong>
            DevLivery est actuellement un projet pédagogique et une
            démonstration. Aucun service commercial n'est proposé.
          </strong>
        </p>
      </section>

      <section className={style.section} aria-labelledby="cgu-access">
        <h2 id="cgu-access">2. Conditions d'accès et création de compte</h2>
        <p>
          L'utilisation des fonctionnalités de DevLivery nécessite la création
          d'un compte utilisateur.
        </p>
        <p>Lors de son inscription, l'utilisateur s'engage à :</p>
        <ul>
          <li>Fournir des informations exactes et à jour.</li>
          <li>Utiliser une adresse e-mail valide.</li>
          <li>Choisir un mot de passe personnel et confidentiel.</li>
          <li>Ne pas usurper l'identité d'une autre personne.</li>
          <li>
            Ne pas utiliser la plateforme à des fins frauduleuses ou
            malveillantes.
          </li>
        </ul>
        <p>
          Chaque utilisateur est responsable de la confidentialité de ses
          identifiants et des actions effectuées depuis son compte.
        </p>
        <p>
          Un utilisateur peut utiliser DevLivery en tant que client et, s'il le
          souhaite, créer également un profil développeur.
        </p>
      </section>

      <section className={style.section} aria-labelledby="cgu-client">
        <h2 id="cgu-client">3. Règles applicables aux clients</h2>
        <p>
          Les clients peuvent utiliser la plateforme pour présenter leurs
          besoins informatiques et solliciter l'aide de développeurs.
        </p>
        <p>Ils s'engagent notamment à :</p>
        <ul>
          <li>
            Décrire leurs problèmes de manière claire et aussi précise que
            possible.
          </li>
          <li>
            Fournir des informations utiles à la compréhension de leur demande.
          </li>
          <li>Respecter les développeurs et leurs propositions.</li>
          <li>
            Ne pas publier de contenus illicites, injurieux ou portant atteinte
            aux droits d'autrui.
          </li>
          <li>
            Ne pas utiliser la plateforme pour diffuser des demandes
            frauduleuses ou malveillantes.
          </li>
        </ul>
        <p>
          Les clients restent responsables des informations et contenus transmis
          dans leurs commandes.
        </p>
      </section>

      <section className={style.section} aria-labelledby="cgu-developer">
        <h2 id="cgu-developer">4. Règles applicables aux développeurs</h2>
        <p>
          Les utilisateurs souhaitant proposer leurs compétences peuvent créer
          un profil développeur en renseignant leurs informations
          professionnelles, leurs compétences techniques, leurs spécialités et
          un tarif horaire indicatif.
        </p>
        <p>Les développeurs s'engagent à :</p>
        <ul>
          <li>Présenter honnêtement leurs compétences.</li>
          <li>Renseigner des informations cohérentes et à jour.</li>
          <li>Étudier les demandes avant de déposer une candidature.</li>
          <li>Respecter les clients et les autres utilisateurs.</li>
          <li>
            Ne pas proposer de solutions portant atteinte à la sécurité
            informatique ou aux droits d'autrui.
          </li>
        </ul>
        <p>
          La disponibilité du développeur peut être modifiée depuis son espace
          personnel.
        </p>
        <p>
          Chaque commande est un forfait d&apos;une heure, au tarif horaire du
          développeur. Les paiements sont fictifs : ils passent par le mode test
          de Stripe, aucune somme réelle n&apos;est débitée ni versée. Ne
          saisissez jamais une vraie carte bancaire.
        </p>
      </section>

      <section className={style.section} aria-labelledby="cgu-orders">
        <h2 id="cgu-orders">
          5. Fonctionnement des commandes et suivi des missions
        </h2>
        <p>
          DevLivery propose plusieurs fonctionnalités permettant aux
          utilisateurs d'interagir autour des demandes publiées.
        </p>

        <h3>Création d'une commande</h3>
        <p>
          Un client peut publier une commande décrivant son problème
          informatique et les compétences recherchées.
        </p>

        <h3>Candidatures et propositions directes</h3>
        <p>
          Les développeurs peuvent candidater aux commandes disponibles. Les
          clients peuvent également adresser directement une proposition à un
          développeur.
        </p>

        <h3>Acceptation et suivi</h3>
        <p>
          Lorsqu'une proposition est acceptée, la commande évolue dans les
          différents statuts prévus par la plateforme afin de permettre le suivi
          de son avancement.
        </p>

        <h3>Clôture d'une commande</h3>
        <p>
          Le client peut clôturer une commande lorsque celle-ci est considérée
          comme terminée dans le cadre de la démonstration.
        </p>

        <p>
          Ces fonctionnalités illustrent un parcours de mise en relation. Elles
          ne constituent pas une garantie de réalisation effective d'une
          prestation informatique ni un engagement commercial entre DevLivery et
          ses utilisateurs.
        </p>
      </section>

      <section className={style.section} aria-labelledby="cgu-responsibility">
        <h2 id="cgu-responsibility">
          6. Responsabilités et limites du service
        </h2>
        <p>
          DevLivery étant un projet pédagogique, l'équipe met la plateforme à
          disposition à des fins de démonstration et d'apprentissage.
        </p>
        <p>À ce titre, l'équipe ne garantit pas :</p>
        <ul>
          <li>Une disponibilité permanente de la plateforme.</li>
          <li>L'absence d'erreurs ou de dysfonctionnements.</li>
          <li>
            La réalisation effective des demandes ou des missions présentées.
          </li>
          <li>La disponibilité permanente des fonctionnalités proposées.</li>
        </ul>
        <p>
          Les utilisateurs restent responsables de leurs échanges, des
          informations qu'ils publient et de l'utilisation qu'ils font de la
          plateforme.
        </p>
        <p>
          L'équipe se réserve la possibilité de suspendre temporairement l'accès
          au service pour des raisons techniques, de maintenance ou de sécurité.
        </p>
      </section>

      <section className={style.section} aria-labelledby="cgu-data">
        <h2 id="cgu-data">7. Données personnelles et sécurité</h2>
        <p>
          DevLivery collecte certaines données nécessaires au fonctionnement de
          la plateforme, notamment lors de la création d'un compte et de
          l'utilisation des fonctionnalités proposées.
        </p>
        <p>
          Les modalités de collecte, d'utilisation, de conservation et de
          protection des données personnelles sont détaillées dans notre{" "}
          <Link href="/legals/privacy">politique de confidentialité</Link>.
        </p>
        <p>
          Les utilisateurs sont invités à ne pas communiquer d'informations
          confidentielles, de mots de passe ou de données sensibles dans les
          descriptions de commandes et les échanges réalisés sur la plateforme.
        </p>
      </section>

      <section className={style.section} aria-labelledby="cgu-contact">
        <h2 id="cgu-contact">8. Contact et réclamations</h2>
        <p>
          Pour toute question concernant le fonctionnement de DevLivery, une
          difficulté technique ou une demande relative à l'utilisation de la
          plateforme, les utilisateurs peuvent contacter l'équipe du projet par
          le canal de contact mis à leur disposition.
        </p>
        <p>
          Les demandes seront examinées dans la mesure des moyens disponibles
          pour l'équipe pédagogique.
        </p>
      </section>

      <section className={style.section} aria-labelledby="cgu-final">
        <h2 id="cgu-final">9. Évolution des présentes conditions</h2>
        <p>
          Ces conditions peuvent être modifiées afin de tenir compte des
          évolutions pédagogiques et techniques du projet.
        </p>
        <p>
          En cas d'évolution vers un véritable service commercial, les présentes
          conditions devront être entièrement réexaminées et adaptées au nouveau
          fonctionnement, notamment concernant les prestations, les paiements,
          les responsabilités et les droits des utilisateurs.
        </p>
        <p className={style.wink}>
          // Moins de bugs, plus de commits, et toujours un peu de café.
        </p>
      </section>
    </article>
  );
}
