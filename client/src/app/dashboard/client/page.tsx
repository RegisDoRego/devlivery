import style from "../client/client.module.css"
import AccountHeader from "../../components/AccountHeader"
import Link from "next/link"

export default function DashboardClient () {
    return(
        <>
            <AccountHeader />

            <h1 className={style.title} >Bonjour Léa</h1>

            <div className={style.header}>
                <p>Une commande attend votre intervention: Validez-là pour procéder au paiement</p>

                <Link className={style.postOrder} href= "/TODO">Publier une commande</Link>
                <Link className={style.devList} href = "/developers">Trouver un développeur</Link>
            </div>

            <div className={style.orderCards}>

                <article className={style.card}>En recherche de developpeur<span>1</span></article>
                <article className={style.card}>En cours<span>1</span></article>
                <article className={style.card}>A valider<span>1</span></article>
            </div>

            <div className={style.wrapper}>
                <div className={style.orders}>
                    <div className={style.ordersHeader} >
                        <h2>Mes commandes</h2>
                        <Link href= "/TODO">Tout voir</Link>
                    </div>

                    <ul className={style.orderList}>
                        <li className={style.order}>
                            <div className={style.orderInfo}>
                                <p className={style.orderTitle}>Formulaire de contact qui ne s'envoie plus</p>
                                <p className={style.orderData}>Karim D. · React, Next.js</p>
                            </div>
                                <span className={`${style.status} ${style.toValidate}`}>Terminée, à valider</span>
                                <span className={style.price}>45 €</span>
                            <Link href="/TODO" className={style.action}>Valider</Link>
                        </li>

                        <li className={style.order}>
                            <div className={style.orderInfo}>
                                <p className={style.orderTitle}>Erreur CORS entre le front et l'API</p>
                                <p className={style.orderData}>Camille R. · Node.js, Express</p>
                            </div>
                                <span className={`${style.status} ${style.inProgress}`}>En cours</span>
                                <span className={style.price}>40 €</span>
                            <Link href="/TODO" className={style.action}>Messages</Link>
                        </li>

                        <li className={style.order}>
                            <div className={style.orderInfo}>
                                <p className={style.orderTitle}>Problème de requête SQL sur la page produits</p>
                                <p className={style.orderData}>Commande ouverte · 2 propositions</p>
                            </div>
                                <span className={`${style.status} ${style.searching}`}>À la recherche</span>
                                <span className={style.price}>—</span>
                            <Link href="/TODO" className={style.action}>Choisir</Link>
                        </li>

                        <li className={style.order}>
                            <div className={style.orderInfo}>
                                <p className={style.orderTitle}>Mise en page cassée sur mobile</p>
                                <p className={style.orderData}>Inès B. · CSS</p>
                            </div>
                                <span className={`${style.status} ${style.paid}`}>Clôturée et payée</span>
                                <span className={style.price}>50 €</span>
                            <Link href="/TODO" className={style.action}>Détails</Link>
                        </li>
                    </ul>

                </div>
            </div>
        </>
    )
}