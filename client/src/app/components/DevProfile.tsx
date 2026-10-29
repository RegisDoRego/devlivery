import style from "./devProfile.module.css"

export default function DevProfile() {
    return(
        <article className={style.devCards}>

            <div className={style.header}>
                <span className={style.avatar}>K</span>
                <div>
                    <p className={style.name}>Karim D.</p>
                    <p className={style.specialities}>Front-end / DevOps</p>
                </div>
            </div>
            
            <div className={style.stacks}>
                <ul className={style.stackChoice}>
                    <li>React</li>
                    <li>Next.js</li>
                </ul>
            </div>

            <div className={style.infos}>
                <span className={style.price}>💵 45 €</span>
                <span className={style.note}>⭐ 4,9</span>
                <span className={style.responseTime}>🕑~ 6min</span>
            </div>

            <button className={style.button}>Voir la fiche</button>
        </article>
    )
}