import Link from "next/link";
import Image from "next/image";
import style from "./hero.module.css";

export default function Hero() {
  return (
    <section className={style.hero}>
      <div className={style.pitch}>
        <p className={style.motto}>
          <span className={style.emdash}>—</span>Débloquez votre code
        </p>
        <h1 className={style.title}>
          Un développeur, pour régler votre problème en une heure
        </h1>
        <p className={style.text}>
          Décrivez ce qui bloque. Un développeur disponible se propose, vous
          choisissez, et vous ne payez qu'une fois la commande terminée.
        </p>

        <div className={style.buttons}>
          <Link href="/developers" className={style.buttonClient}>
            Je cherche un dev
          </Link>
          <Link href="/developers/register" className={style.buttonDev}>
            Je suis dev
          </Link>
        </div>
      </div>

      <div className={style.logo}>
        <Image
          src="/big_logo-devlivery.png"
          alt="logo-Devlivery"
          width={350}
          height={200}
        />
      </div>
    </section>
  );
}
