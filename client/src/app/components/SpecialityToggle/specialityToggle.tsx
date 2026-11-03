"use client";

import { useState } from "react";
import style from "./specialityToggle.module.css";

type SpecialityToggleProps = {
  label: string;
};

export default function SpecialityToggle({ label }: SpecialityToggleProps) {
  const [isOn, setIsOn] = useState(false);

  return (
    <button
      type="button"
      className={style.speciality}
      aria-pressed={isOn}
      onClick={() => setIsOn(!isOn)}
    >
      {label}
    </button>
  );
}
