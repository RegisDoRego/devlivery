"use client";
import Link from "next/link";
import type { Devs } from "../../../types/types";
import style from "./devProfile.module.css";
import ToggleButton from "../ToggleButton/toggleButton";
import { useState } from "react";

interface DevProfileProps {
  dev: Devs;
  // Visiteur sans compte : le bouton mène à l'inscription au lieu de la fiche
  requiresAccount?: boolean;
}

export default function DevProfile({
  dev,
  requiresAccount = false,
}: DevProfileProps) {
  const { firstname, lastname } = dev.user;
  const [isHidden, setIsHidden] = useState(true);
  const visibleStacks = isHidden ? dev.stacks.slice(0, 2) : dev.stacks;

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
          {visibleStacks.map(({ stack }) => (
            <li key={stack.id}>{stack.name}</li>
          ))}
        </ul>

        {dev.stacks.length > 2 && (
          <ToggleButton
            className={style.availability}
            offLabel="Voir"
            onLabel="Réduire"
            isOn={!isHidden}
            onToggle={() => setIsHidden((prev) => !prev)}
          />
        )}
      </div>

      <div className={style.infos}>
        <span className={style.price}>
          <span aria-hidden="true">💵</span> {Number(dev.priceHour)} €
        </span>
      </div>

      <Link
        href={
          requiresAccount ? "/register?from=order" : `/developers/${dev.id}`
        }
        className={style.button}
      >
        Proposer une commande
      </Link>
    </article>
  );
}
