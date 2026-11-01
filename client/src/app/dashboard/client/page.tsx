import AccountHeader from "../../components/AccountHeader"

export default function DashboardClient () {
    return(
        <>
            <AccountHeader />

            <h1>Bonjour Léa</h1>

            <p>Une commande attend votre intervention: Validez-là pour procéder au paiement</p>
            <button>Publier une commande</button>
            <button>Trouver un développeur</button>

        </>
    )
}