"use client";
import Link from "next/link";
import type { Devs } from "../../../types/types";
import style from "./devProfile.module.css";

interface DevProfileProps {
  dev: Devs;
}

export default function DevProfile({ dev }: DevProfileProps) {
  const { firstname, lastname } = dev.user;

  return (
    <article className={style.devCards}>
      <div className={style.header}>
        <span className={style.avatar}>{firstname.charAt(0)}</span>
        <div>
          <p className={style.name}>
            {firstname} {lastname.charAt(0)}.
          </p>
          <p className={style.specialities}>
            {dev.specialities.map((s) => s.speciality).join(" / ")}
          </p>
        </div>
      </div>

      <div className={style.stacks}>
        <ul className={style.stackChoice}>
          {dev.stacks.slice(0, 2).map(({ stack }) => (
            <li key={stack.id}>{stack.name}</li>
          ))}
        </ul>
      </div>

      <div className={style.infos}>
        <span className={style.price}>💵 {Number(dev.priceHour)} €</span>
        <span className={style.note}>⭐ 4,9</span>
        <span className={style.responseTime}>🕑~ 6min</span>
      </div>

      <Link href={`/developers/${dev.id}`} className={style.button}>
        Voir la fiche
      </Link>
    </article>
  );
}
