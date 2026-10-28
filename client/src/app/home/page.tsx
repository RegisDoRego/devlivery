import styles from "./home.module.css";
import Hero from "../components/Hero";

export default function Home() {
  return (
    <div className={styles.page}>
      <Hero />
      <main className={styles.main}>
       <p>MIAOU!!!!!!!!!!!!!!!!!!!!!!!!!!!</p>
      </main>
    </div>
  );
}
