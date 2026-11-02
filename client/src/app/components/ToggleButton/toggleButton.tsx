"use client";

import style from "./toggleButton.module.css";

type ToggleButtonProps = {
  offLabel: string;
  onLabel: string;
  className?: string;
  isOn: boolean; // 🆕 l'état vient du parent
  onToggle: () => void; // 🆕 la fonction à appeler au clic
};

export default function ToggleButton({
  offLabel,
  onLabel,
  className,
  isOn,
  onToggle,
}: ToggleButtonProps) {
  return (
    <button
      type="button"
      className={`${style.toggleButton} ${className ?? ""}`}
      aria-pressed={isOn}
      onClick={onToggle}
    >
      {isOn ? onLabel : offLabel}
    </button>
  );
}
