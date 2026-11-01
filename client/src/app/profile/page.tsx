import AccountHeader from "../components/AccountHeader";
import style from "../profile/profile.module.css";
import SpecialityToggle from "../components/specialityToggle";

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
                            <article className={style.names}>Karim D.</article>
                        </div> 

                        <div className={style.name}>
                            <article className={style.firstName}>Karim</article>
                            <article className={style.lastName}>Delmas</article>
                        </div>

                        <div className={style.stacks}>
                            <article>Mes stacks</article>
                            <p>Choisissez vos stacks</p>
                            
                            <ul className={style.stackList}>
                                <li><input type="checkbox" /> Angular</li>
                                <li><input type="checkbox" /> Docker</li>
                                <li><input type="checkbox" /> Express</li>
                                <li><input type="checkbox" /> JavaScript</li>
                                <li><input type="checkbox" /> Next.js</li>
                                <li><input type="checkbox" /> Node.js</li>
                                <li><input type="checkbox" /> PostgreSQL</li>
                                <li><input type="checkbox" /> React</li>
                                <li><input type="checkbox" /> TypeScript</li>
                                <li><input type="checkbox" /> Vue.js</li>
                            </ul>
                        </div>

                        <div className={style.specialities}>
                            <p>Choisissez vos spécialités</p>

                            <ul>
                                <li><SpecialityToggle label="Front-end"/></li>
                                <li><SpecialityToggle label="Back-end"/></li>
                                <li><SpecialityToggle label="Full-stack"/></li>
                                <li><SpecialityToggle label="Mobile"/></li>
                                <li><SpecialityToggle label="DevOps"/></li>
                                <li><SpecialityToggle label="Data"/></li>
                            </ul>
                        </div>

                        <div className={style.price}>
                            <p>Tarif horaire</p>
                           <p className={style.amount}>45</p>
                           <p>€ / heure</p>
                           <p>Définissez votre tarif horaire. Le prix de la commande est figé lors de l'accord</p> 
                        </div>

                        <div className={style.button}>
                             <button className={style.register}>Enregistrer</button>
                            <button className={style.cancel}>Annuler</button>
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