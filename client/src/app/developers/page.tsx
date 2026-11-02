"use client";
import style from "./devList.module.css";
import DevProfile from "../components/DevProfile";
import { useState, useEffect } from "react";
import { Types, Stack } from "@/types/types";

export default function devList() {
  const [devs, setDevs] = useState<Types[]>([]);
  const [stacks, setStacks] = useState<Stack[]>([]);

  useEffect(() => {
    async function loadDevs() {
      const response = await fetch(
        (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001") +
          "/api/devs",
      );
      const data = await response.json();
      setDevs(data);
    }
    loadDevs();
  }, []);

  useEffect(() => {
    async function loadStacks() {
      const response = await fetch(
        (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001") +
          "/api/stacks",
      );
      const data = await response.json();
      setStacks(data);
    }
    loadStacks();
  }, []);

  return (
    <section className={style.devList}>
      <div className={style.pitch}>
        <p className={style.motto}>
          <span className={style.emdash}>—</span>Espace client
        </p>
        <h1 className={style.title}>Développeurs disponibles</h1>
        <p className={style.text}>
          Ouvrez la fiche d'un développeur disponible pour lui proposer une
          commande: il a 15 minutes pour vous répondre.
        </p>
      </div>

      <div className={style.stackSearch}>
        <label className={style.stackName} htmlFor="stack">
          Stack
        </label>
        <select className={style.stackSelect} id="stack" name="stack">
          <option value="">Toutes les stacks</option>
          {stacks.map((stack) => (
            <option key={stack.id}>{stack.name}</option>
          ))}
          <option value="node">Node.js</option>
          <option value="vue">Vue.js</option>
        </select>

        <p>
          <span className={style.results}>6 développeurs disponibles</span>
        </p>
      </div>

      <div className={style.devProfile}>
        <ul className={style.devProfileList}>
          {devs.map((dev) => (
            <li key={dev.id}>
              <DevProfile dev={dev} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
