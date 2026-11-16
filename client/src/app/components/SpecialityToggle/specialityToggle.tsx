"use client";

import style from "./specialityToggle.module.css";

type SpecialityToggleProps = {
  label: string;
  isOn: boolean;
  onToggle: () => void;
  disabled?: boolean;
};

// La page possède les choix ; le bouton les affiche et signale les clics.
export default function SpecialityToggle({
  label,
  isOn,
  onToggle,
  disabled = false,
}: SpecialityToggleProps) {
  return (
    <button
      type="button"
      className={style.speciality}
      aria-pressed={isOn}
      onClick={onToggle}
      disabled={disabled}
    >
      {label}
    </button>
  );
}
