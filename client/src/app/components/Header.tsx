"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import style from "../components/header.module.css";

export default function Header() {

    const pathname = usePathname();

    if (pathname === "/account" || pathname === "/profile" || pathname === "/dashboard/client" || pathname === "/dashboard/developer") return null;

    return (
       <header className={style.header}>
            <nav className={style.nav} aria-label="Navigation principale">
                <Link href="/" className={style.logo} aria-label="Devlivery, accueil">
                     <Image src="/logo-devlivery.png" alt="Devlivery" width={180} height={50} />
                </Link>

                <section className={style.info} aria-label="Informations générales">
                    <Link href="/TODO">Comment ça marche</Link>
                    <Link href="/developers">Développeurs</Link>
                </section>

                <section className={style.auth} aria-label="Authentification">
                    <Link href="/login" className={style.buttonLogin}>Connexion</Link>
                    <Link href="/register" className={style.buttonRegister}>S'inscrire</Link>
                </section>
            
             </nav>

       </header>
    )
}