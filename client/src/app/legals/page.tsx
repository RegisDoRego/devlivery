import type { Metadata } from "next";
import Link from "next/link";
import style from "./legal.module.css";

// permet d'exporter les métadonnées pour le SEO (titre de l'onglet, description).
export const metadata: Metadata = {
  title: "Mentions légales",
  description:
    "Mentions légales de DevLivery : éditeur, hébergement, équipe du projet et propriété intellectuelle.",
};

export default function LegalPage() {
  return (
    // Le <main> est déjà dans layout.tsx : ici, un <article> suffit
    <article className={style.page} aria-labelledby="legal-title">
      <header className={style.intro}>
        <h1 id="legal-title" className={style.title}>
          Mentions légales
        </h1>
        <p className={style.updated}>Dernière mise à jour : 10 novembre 2026</p>
        <p className={style.lead}>
          DevLivery met en relation des personnes bloquées sur un bug et des
          développeurs disponibles tout de suite. Avant de vous débloquer, voici
          qui se cache derrière le code.
        </p>
      </header>

      <section className={style.section} aria-labelledby="legal-project">
        <h2 id="legal-project">Un projet pédagogique</h2>
        <p>
          DevLivery est un <strong>projet de fin de formation</strong>, réalisé
          dans le cadre de la formation{" "}
          <strong>Concepteur Développeur d&apos;Applications</strong> (titre
          professionnel de niveau 6) dispensée par l&apos;école{" "}
          <strong>O&apos;clock</strong>.
        </p>
        <p>
          Il s&apos;agit d&apos;une démonstration :{" "}
          <strong>aucun service commercial n&apos;est proposé</strong>.
        </p>
      </section>

      <section className={style.section} aria-labelledby="legal-team">
        <h2 id="legal-team">L&apos;équipe</h2>
        <p>
          DevLivery a été imaginé, conçu et développé à quatre mains… enfin, à
          huit, par une équipe qui a partagé les dailys, les revues de code et
          quelques conflits Git :
        </p>

        {/* choix des balises <dl> pour description list - <dt> pour description terms et <dd> description details pour l'accessibilité (recommandée par W3C) */}
        <dl className={style.details}>
          <dt>Angélique Panzolato</dt>
          <dd>Product Owner</dd>
          <dt>Sébastien Violleau</dt>
          <dd>Scrum Master et Git Master</dd>
          <dt>Fabien Guibbert</dt>
          <dd>Lead développeur back-end</dd>
          <dt>Régis Do Rego</dt>
          <dd>Lead développeur front-end</dd>
        </dl>
        <p>
          Le projet a été mené sous l&apos;accompagnement de l&apos;équipe
          pédagogique O&apos;clock.
        </p>
      </section>

      <section className={style.section} aria-labelledby="legal-publisher">
        <h2 id="legal-publisher">Éditeur et directeur de la publication</h2>
        <dl className={style.details}>
          <dt>Éditeur</dt>
          <dd>
            L&apos;équipe projet DevLivery (projet étudiant, non commercial)
          </dd>
        </dl>
      </section>

      <section className={style.section} aria-labelledby="legal-hosting">
        <h2 id="legal-hosting">Hébergement</h2>
        <p>
          Le site est hébergé sur un serveur privé virtuel (VPS) mis à
          disposition dans le cadre de la formation.
        </p>
        <dl className={style.details}>
          <dt>Hébergeur</dt>
          <dd>
            <span className={style.todo}>
              [VPS KOUROU fourni par O&apos;clock]
            </span>
          </dd>
        </dl>
      </section>

      <section className={style.section} aria-labelledby="legal-ip">
        <h2 id="legal-ip">Propriété intellectuelle</h2>
        <p>
          Le code, les maquettes, les textes et le logo de DevLivery ont été
          créés par l&apos;équipe projet. Toute reproduction, même partielle,
          sans autorisation de l&apos;équipe est interdite.
        </p>
        <h3>Crédits</h3>
        <p>
          Polices <strong>Inter</strong> et <strong>JetBrains Mono</strong>,
          distribuées sous licence libre SIL Open Font License.
        </p>
      </section>

      <section className={style.section} aria-labelledby="legal-liability">
        <h2 id="legal-liability">Responsabilité</h2>
        <p>
          DevLivery étant un projet de démonstration, l&apos;équipe ne peut pas
          garantir la disponibilité permanente du site ni l&apos;absence de
          bugs. Oui, même sur une plateforme qui promet de les corriger.
        </p>
      </section>

      <section className={style.section} aria-labelledby="legal-data">
        <h2 id="legal-data">Données personnelles et cookies</h2>
        <p>
          Les données que vous nous confiez, et le seul cookie que nous
          utilisons, sont détaillés dans notre{" "}
          <Link href="/legals/privacy">politique de confidentialité</Link>.
        </p>
        <p className={style.wink}>
          $ made with a lot of coffee & console.log() — et beaucoup de
          relectures.
        </p>
      </section>
    </article>
  );
}
