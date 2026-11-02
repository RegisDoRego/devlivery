import style from "../developer/developer.module.css"
import AccountHeader from "../../components/AccountHeader"
import Link from "next/link"

export default function DashboardClient () {
    return(
        <>
            <AccountHeader />

            <h1 className={style.title} >Bonjour Karim</h1>

            <div className={style.header}>
                <p>Une demande directe attend votre réponse: acceptez là avant la fin du délai.</p>
            </div>

            <div className={style.orderCards}>

                <article className={style.card}>Tarif Horaire<span>45 €</span></article>
                <article className={style.card}>Commandes réalisées<span>1</span></article>
                <article className={style.card}>Note Moyenne<span>4,9 ⭐</span></article>
                <article className={style.card}>Temps de réponse<span>🕑 ~ 6 min</span></article>
            </div>

            <div className={style.wrapper}>
                <div className={style.orders}>
                    <div className={style.ordersHeader} >
                        <h2>Demande directe</h2>                                
                        <span className={`${style.status} ${style.toValidate}`}>Répondre avant 11 min</span>

                        <Link href= "/TODO">Tout voir</Link>
                    </div>

                    <div className={style.orderList}>
                            <div className={style.orderInfo}>
                                
                                <p className={style.orderTitle}>Formulaire de contact qui ne s'envoie plus</p>
                                <p className={style.orderData}>Léa M. · React, Next.js · <span className={style.price}>votre tarif 45 €</span></p>
                                <p>Depuis la mise à jour de Next.js, le bouton "Envoyer" ne fait plus rien et la console affiche une erreur 500 sur la route API</p>
                            </div>
                               

                                <Link href="/TODO" className={style.actionAccept}>Accepter</Link>
                                <Link href="/TODO" className={style.actionRefuse}>Refuser</Link>
                    </div>
                </div>


                 <div className={style.orders}>
                    <div className={style.ordersHeader} >
                        <h2>Commandes ouvertes pour vos stacks</h2>                               

                        <Link href= "/TODO">Tout voir</Link>
                    </div>
                    
                        <ul className={style.orderList}>
                        

                        <li className={style.order}>
                            <div className={style.orderInfo}>
                                <p className={style.orderTitle}>Image Docker ne démarre plus après la mise à jour</p>
                                <p className={style.orderData}>Docker · publiée il y a 9 min · 1 proposition </p>
                            </div>
                                <span className={style.price}>40 €</span>
                            <Link href="/TODO" className={style.action}>Me proposer</Link>
                        </li>

                        <li className={style.order}>
                            <div className={style.orderInfo}>
                                <p className={style.orderTitle}>Problème de requête SQL sur la page produits</p>
                                <p className={style.orderData}>PostgreSQL · publiée il y a 4 minutes · 2 propositions</p>
                            </div>
                                <span className={style.price}>60 €</span>
                            <Link href="/TODO" className={style.action}>Me proposer</Link>
                        </li>

                        <li className={style.order}>
                            <div className={style.orderInfo}>
                                <p className={style.orderTitle}>Composant React qui s'aaffiche en boucle</p>
                                <p className={style.orderData}>React, TypeScript · publiée il y a 12 min · aucune proposition</p>
                            </div>
                                <span className={style.price}>50 €</span>
                            <Link href="/TODO" className={style.action}>Me proposer</Link>
                        </li>
                    </ul>

                </div>
            </div>
        </>
    )
}