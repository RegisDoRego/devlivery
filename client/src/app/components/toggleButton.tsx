"use client";

import { useState } from "react";
import style from "../components/toggle.module.css"

type ToggleButtonProps = {
    offLabel: string;
    onLabel: string;
    className: string;
};

 export default function ToggleButton({offLabel, onLabel, className} : ToggleButtonProps) {
    const [isOn, setIsOn] = useState(false);

    return (
            <button className={style.toggleButton}
            type="button" 
            aria-pressed={isOn}
            onClick={() => setIsOn(!isOn)}
            >
                {isOn ? onLabel : offLabel}
            </button>
    )
 }