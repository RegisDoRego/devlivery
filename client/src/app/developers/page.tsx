"use client";
import style from "./devList.module.css";
import DevProfile from "../components/DevProfile/DevProfile";
import { useState, useEffect } from "react";
import { Devs, Stack } from "@/types/types";
import { getAllAvailable, getAllDevs, getAllStacks } from "../lib/api";

export default function DevList() {
  const [devs, setDevs] = useState<Devs[]>([]);
  const [stacks, setStacks] = useState<Stack[]>([]);
  const [search, setSearch] = useState("");

  useEffect(() => {
    async function loadDevs() {
      const response = await getAllAvailable();
      setDevs(response);
    }
    loadDevs();
  }, []);

  useEffect(() => {
    async function loadStacks() {
      const data = await getAllStacks();
      setStacks(data);
    }
    loadStacks();
  }, []);

  const filteredDevs = search
    ? devs.filter((dev) =>
        dev.stacks.some(({ stack }) => stack.name === search),
      )
    : devs;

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
        <select
          className={style.stackSelect}
          id="stack"
          name="stack"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
          }}
        >
          <option value={""}>Toutes les stacks</option>
          {stacks.map((stack) => (
            <option key={stack.id}>{stack.name}</option>
          ))}
        </select>

        <p>
          <span className={style.results}>
            {filteredDevs.length} développeurs disponibles
          </span>
        </p>
      </div>

      <div className={style.devProfile}>
        <ul className={style.devProfileList}>
          {filteredDevs.map((dev) => (
            <li key={dev.id}>
              <DevProfile dev={dev} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
