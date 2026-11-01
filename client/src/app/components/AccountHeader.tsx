import style from "../components/accountHeader.module.css"
import Image from "next/image"
import Link from "next/link"
import ToggleButton from "../components/toggleButton"


export default function account() {
    return(
         <header className={style.header}>
            <nav className={style.nav} aria-label="Navigation principale">
                <Link href="/" className={style.logo} aria-label="Devlivery, accueil">
                     <Image src="/logo-devlivery.png" alt="Devlivery" width={180} height={50} />
                </Link>

                <ul className={style.account}>
                    <li><Link href="/dashboard">Tableau de bord</Link></li>
                    <li><Link href="/TODO">Commandes</Link></li>
                    <li><Link href="/TODO">Historique</Link></li>
                    <li><Link href="/profile" aria-current="page">Mon profil</Link></li>
                </ul>

                <section className={style.toggleButton} aria-label="Boutons de statuts">
                    <p className={style.awaiting}>En attente <span className={style.badge}>1</span></p>

                    <ToggleButton className ={style.userStatus} offLabel="Client" onLabel="Développeur" />
                    <ToggleButton className={style.availability} offLabel="Indisponible" onLabel="Disponible" />

                    <Link href="/" className={style.buttonLogout}>Déconnexion</Link>
                </section>
             </nav>

            <div>
                <p className={style.warningText}>
                    ⚠️ Vous etes INDISPONIBLE. Les clients ne voient pas votre fiche, ne peuvent pas vous envoyer de demande et vous ne pouvez pas vous positionner sur une commande.
                </p>
            </div>
       </header>
    )
}