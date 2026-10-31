import style from "../components/accountHeader.module.css"
import Image from "next/image"
import Link from "next/link"
import ToggleButton from "../components/toggleButton"


export default function account() {
    return(
         <header className={style.header}>
            <nav className={style.nav} aria-label="Navigation principale">
                <Link href="/home" className={style.logo} aria-label="Devlivery, accueil">
                     <Image src="/logo-devlivery.png" alt="Devlivery" width={180} height={50} />
                </Link>

                <section className={style.account} aria-label="Compte personnel">
                    <Link href="/account">Tableau de bord</Link>
                    <Link href="/TODO">Mes commandes</Link>
                    <Link href="/TODO">Mon historique</Link>
                    <Link href="/profile">Mon profil</Link>
                </section>

                <section className={style.buttons} aria-label="Boutons de statuts">
                    <ToggleButton className ={style.userStatus} offLabel="Client" onLabel="Développeur" />
                    <ToggleButton className={style.availability} offLabel="Indisponible" onLabel="Disponible" />

                    <Link href="/TODO" className={style.buttonLogout}>Déconnexion</Link>
                </section>
             </nav>

       </header>
    )
}