"use client";

import { useState, useEffect } from "react";
import style from "../UserWelcomeTitle/userWelcomeTitle.module.css";
import { getAuthenticatedUser } from "../../lib/auth";

export default function UserWelcomeTitle() {
    const [userName, setUserName] = useState("");

    useEffect(() => {
        // Récupère le nom de l'utilisateur connecté
        getAuthenticatedUser().then((user) => setUserName(user.firstname))
            .catch((error) => {
                console.error("Erreur lors de la récupération de l'utilisateur :", error);
            });
    }, []);

    

    return (
        <h1 className={style.title}>Bonjour {userName}</h1>
    )
}