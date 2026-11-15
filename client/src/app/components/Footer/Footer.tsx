import Link from "next/link";
import style from "./footer.module.css";

export default function Footer() {
  return (
    <footer className={style.footer}>
      <section className={style.legal} aria-label="Informations légales">
        <Link href="/legals" className={style.footerLegal}>
          Mentions légales
        </Link>

        <Link href="/legals/privacy" className={style.footerConfidential}>
          Confidentialité
        </Link>

        <Link href="/legals/cgu" className={style.footerLegal}>
          CGU / CGV
        </Link>
      </section>
    </footer>
  );
}
