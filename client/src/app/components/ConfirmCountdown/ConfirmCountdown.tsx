"use client";

import { useEffect, useState } from "react";

// 872 → "14 min 32 s" ; 82800 → "23 h 00 min"
function formatRemaining(totalSeconds: number) {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const pad = (value: number) => String(value).padStart(2, "0");

  if (hours > 0) return `${hours} h ${pad(minutes)} min`;
  return `${minutes} min ${pad(totalSeconds % 60)} s`;
}

// Affichage seulement : c'est l'API qui valide la commande à l'heure dite
export default function ConfirmCountdown({
  autoConfirmAt,
}: {
  autoConfirmAt: string;
}) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const remaining = Math.ceil((new Date(autoConfirmAt).getTime() - now) / 1000);

  if (remaining <= 0) return <p>Validation automatique en cours…</p>;
  return (
    <p>
      Sans réponse de votre part, le paiement sera validé automatiquement dans{" "}
      <strong>{formatRemaining(remaining)}</strong>.
    </p>
  );
}
