import Image from "next/image";
import style from "./hero.module.css";

export default function Hero() {
  return (
    <section className={style.hero} aria-labelledby="hero-title">
      <div className={style.pitch}>
        <p className={style.motto}>
          <span className={style.emdash} aria-hidden="true">
            —
          </span>
          Débloquez votre code
        </p>
        <h1 className={style.title} id="hero-title">
          Un développeur pour débloquer votre projet
        </h1>
        <p className={style.text}>
          Décrivez ce qui bloque. Un développeur disponible se propose, vous
          choisissez, puis vous suivez le travail et validez la commande
          terminée.
        </p>
      </div>

      <div className={style.logo}>
        <Image
          src="/big_logo-devlivery.png"
          alt="Devlivery"
          width={350}
          height={200}
          priority
        />
      </div>
    </section>
  );
}
