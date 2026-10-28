import Link from "next/link";
import style from "../components/footer.module.css"

export default function Footer() {
    return (
        <footer className={style.footer}>
            <section className={style.legal} aria-label="Mentions légales">
                <Link href="/TODO" className={style.footerLegal}>Mentions légales</Link>
                <Link href="/TODO" className={style.footerConfidential}>Confidentialité</Link>
            </section> 
        </footer>
    )
}