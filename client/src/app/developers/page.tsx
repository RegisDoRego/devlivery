import style from "./devList.module.css";
import DevProfile from "../components/DevProfile/DevProfile";

export default function devList() {
  return (
    <section className={style.devList}>
      <div className={style.pitch}>
        <p className={style.motto}>
          <span className={style.emdash}>—</span>Espace client
        </p>
        <h1 className={style.title}>Développeurs disponibles</h1>
        <p className={style.text}>
          Ouvrez la fiche d'un dévloppeur disponible pour lui proposer une
          commande: il a 15 minutes pour vous répondre.
        </p>
      </div>

      <div className={style.stackSearch}>
        <label className={style.stackName} htmlFor="stack">
          Stack
        </label>
        <select className={style.stackSelect} id="stack" name="stack">
          <option value="">Toutes les stacks</option>
          <option value="react">React</option>
          <option value="node">Node.js</option>
          <option value="vue">Vue.js</option>
        </select>

        <p>
          <span className={style.results}>6 développeurs disponibles</span>
        </p>
      </div>

      <div className={style.devProfile}>
        <ul className={style.devProfileList}>
          <li>
            <DevProfile />
          </li>
          <li>
            <DevProfile />
          </li>
          <li>
            <DevProfile />
          </li>
          <li>
            <DevProfile />
          </li>
          <li>
            <DevProfile />
          </li>
          <li>
            <DevProfile />
          </li>
          <li>
            <DevProfile />
          </li>
          <li>
            <DevProfile />
          </li>
          <li>
            <DevProfile />
          </li>
        </ul>
      </div>
    </section>
  );
}
