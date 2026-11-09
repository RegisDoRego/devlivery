"use client";

import { useState, useEffect } from "react";
import { Devs } from "@/types/types";
import { getMyProfile } from "@/app/lib/api";
import style from "../DeveloperStats/developerStats.module.css";


export default function DeveloperStats() {
    const [profile, setProfile] = useState<Devs | null>(null);

    useEffect(() => {
        // Récupère le profile du développeur connecté
        getMyProfile().then((profile) => setProfile(profile))
            .catch((error) => {
                console.error("Erreur lors de la récupération de l'utilisateur :", error);
            });
    }, []);

    if (!profile) return null;

    return (
        <article className={style.card}>
          Tarif Horaire<span>{profile.priceHour} €</span>
        </article>
    )
}