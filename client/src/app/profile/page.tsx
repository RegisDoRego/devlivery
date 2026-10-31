import AccountHeader from "../components/AccountHeader";
import style from "../account/account.module.css";

export default function account() {
    return(
        <>
            <AccountHeader />

            <main className={style.devProfile}>
                <h1>Modifier mon profil</h1>
                <p>Vous arrivez "indisponible" à chaque connexion: passez "disponible" quand vous êtes prêt à travailler.</p>

                <section className={style.layout}>
                    <div className={style.presentationCard}>
                       <div className={style.profileHeader}>
                            <article className={style.avatar}><p>K</p></article>
                            <article className={style.name}>Karim D.</article>
                        </div> 

                        <div className={style.name}>
                            <article className={style.firstName}>Karim</article>
                            <article className={style.lastName}>Delmas</article>
                        </div>

                        <div className={style.stacks}>
                            <article>Mes stacks</article>
                            <p>Choisissez vos stacks</p>
                            
                            <ul className={style.stackList}>
                                <li>Angular</li>
                                <li>Docker</li>
                                <li>Express</li>
                                <li>JavaScript</li>
                                <li>Next.js</li>
                                <li>Node.js</li>
                                <li>PostgreSQL</li>
                                <li>React</li>
                                <li>TypeScript</li>
                                <li>Vue.js</li>
                            </ul>
                        </div>

                        <div className={style.specialities}>
                            <p>Choisissez vos spécialités</p>

                            <ul>
                                <li>Front-end</li>
                                <li>Back-end</li>
                                <li>Full-stack</li>
                                <li>Mobile</li>
                                <li>DevOps</li>
                                <li>Data</li>
                            </ul>
                        </div>

                        <div className={style.price}>
                            <p>Tarif horaire</p>
                           <p>45</p>
                           <p>€ / heure</p>
                           <p>Définissez votre tarif horaire. Le prix de la commande est figé lors de l'accord</p> 
                        </div>

                        <div className={style.button}>
                             <button>Enregistrer</button>
                            <button>Annuler</button>
                        </div>
                       
                    </div>

                    <div className={style.sideCard}>
                        <article className={style.avatar}><p>K</p></article>
                        <article className={style.name}>Karim D.</article>
                    </div>


                </section>
            </main>
         </>
    )
}