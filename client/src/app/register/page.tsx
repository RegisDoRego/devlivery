"use client";

import { useState, useEffect, Suspense, type SubmitEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import style from "./register.module.css";
import type { APIError } from "@/types/api";
import type { Stack } from "@/types/types";
import Link from "next/link";
import { API_URL } from "@/app/lib/api";

const devSpecialities = [
  { value: "front", label: "Front-end" },
  { value: "back", label: "Back-end" },
  { value: "fullstack", label: "Full-stack" },
  { value: "mobile", label: "Mobile" },
  { value: "devops", label: "DevOps" },
  { value: "data", label: "Données" },
];

// Arrivée depuis « Proposer une commande » sur l'accueil : on explique pourquoi
function OrderNotice() {
  const from = useSearchParams().get("from");
  if (from !== "order") return null;
  return (
    <p role="status" className={style.notice}>
      Pour proposer une commande à un développeur, vous devez d&apos;abord créer
      un compte.
    </p>
  );
}

export default function Register() {
  const [accountType, setAccountType] = useState<"client" | "developer">(
    "client",
  );
  const [firstname, setFirstname] = useState("");
  const [lastname, setLastname] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [priceHour, setPriceHour] = useState("");
  const [confirm, setConfirm] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);
  const [hasAcceptedTerms, setHasAcceptedTerms] = useState(false);
  const [specialities, setSpecialities] = useState<string[]>([]);
  const [stacks, setStacks] = useState<Stack[]>([]);
  const [selectedStacks, setSelectedStacks] = useState<number[]>([]);
  const router = useRouter();

  const toggleSpeciality = (value: string) => {
    setSpecialities((current) =>
      current.includes(value)
        ? current.filter((s) => s !== value)
        : current.length < 2
          ? [...current, value]
          : current,
    );
  };

  const toggleStack = (id: number) => {
    setSelectedStacks((current) =>
      current.includes(id)
        ? current.filter((stackId) => stackId !== id)
        : [...current, id],
    );
  };

  useEffect(() => {
    const controller = new AbortController();

    const fetchStacksFromApi = async () => {
      try {
        const responseFromApi = await fetch(`${API_URL}/stacks`, {
          signal: controller.signal,
        });
        if (!responseFromApi.ok) {
          throw new Error(`Erreur HTTP ${responseFromApi.status}`);
        }
        const stacksFromApi = await responseFromApi.json();

        setStacks(stacksFromApi);
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          console.log("requête avortée");
          return;
        }
        setErrorMessage("Impossible de récupérer les stacks");
      }
    };

    fetchStacksFromApi();

    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!isSuccess) return;

    const timer = setTimeout(() => {
      router.push("/login");
    }, 3000);

    return () => clearTimeout(timer);
  }, [isSuccess, router]);

  const handleSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage("");

    if (!hasAcceptedTerms) {
      setErrorMessage(
        "Veuillez accepter les Mentions Légales et la Politique de confidentialité.",
      );
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch(`${API_URL}/auth/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          firstname,
          lastname,
          email,
          password,
          confirm,
          accountType,
          acceptedTerms: hasAcceptedTerms,
          ...(accountType === "developer"
            ? {
                priceHour: Number(priceHour),
                specialities,
                stacks: selectedStacks,
              }
            : {}),
        }),
      });
      if (!response.ok) {
        const error: APIError = await response.json();
        setErrorMessage(error.error);
        return;
      }

      setIsSuccess(true);
      setFirstname("");
      setLastname("");
      setEmail("");
      setPassword("");
      setConfirm("");
    } catch {
      setErrorMessage("Impossible de contacter le serveur");
    } finally {
      setIsLoading(false);
    }
  };
  if (isSuccess) {
    return (
      <section className={style.formRegister}>
        <div className={`${style.formCard} ${style.success}`} role="status">
          <h2>Inscription réussie !</h2>
          <p>Votre compte a bien été créé.</p>
          <p>Vous allez être redirigé vers la page de connexion...</p>
          <Link href="/login">Se connecter</Link>
        </div>
      </section>
    );
  }
  return (
    <section
      className={style.formRegister}
      aria-label="Formulaire d'inscription"
    >
      {/*aria-label = sert pour les lecteurs d'écrans*/}

      <div className={style.formCard}>
        <h1 className={style.title}>Créer un compte</h1>
        <Suspense fallback={null}>
          <OrderNotice />
        </Suspense>
        <form className={style.form} onSubmit={handleSubmit}>
          {/*fieldset est un cadre qui regroupe plusieurs champs, utile ici pour un lecteur d'écran qui voit les deux boutons comme un seul choix*/}
          {/*legend est le titre du cadre il se place apres le fieldset*/}

          <fieldset className={style.choice}>
            <legend>Je m'inscris en tant que</legend>
            <label>
              <input
                type="radio"
                name="accountType"
                value="client"
                checked={accountType === "client"}
                onChange={() => setAccountType("client")}
              />{" "}
              Client
            </label>
            <label>
              <input
                type="radio"
                name="accountType"
                value="developer"
                checked={accountType === "developer"}
                onChange={() => setAccountType("developer")}
              />{" "}
              Développeur
            </label>
          </fieldset>
          <input
            type="text"
            name="firstname"
            id="firstname"
            placeholder="Prénom"
            value={firstname}
            onChange={(e) => setFirstname(e.target.value)}
            required
            className={style.input}
            aria-label="prénom"
          />
          <input
            type="text"
            name="lastname"
            id="lastname"
            placeholder="Nom"
            value={lastname}
            onChange={(e) => setLastname(e.target.value)}
            required
            className={style.input}
            aria-label="Nom de famille"
          />
          <input
            type="email"
            name="email"
            id="email"
            placeholder="E-mail"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className={style.input}
            aria-label="E-mail"
          />
          <input
            type="password"
            name="password"
            id="password"
            placeholder="Mot de passe"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className={style.input}
            aria-label="mot de passe"
          />
          <input
            type="password"
            name="confirm"
            id="confirm"
            placeholder="Confirmation mot de passe"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            required
            className={style.input}
            aria-label="confirmation mot de passe"
          />

          {/* Si le compte choisi est développeur alors, on affiche les champs appropriés*/}

          {accountType === "developer" && (
            <input
              type="number"
              name="priceHour"
              id="priceHour"
              placeholder="Tarif horaire (€)"
              value={priceHour}
              onChange={(e) => setPriceHour(e.target.value)}
              required
              min={1}
              step={1}
              className={style.input}
              aria-label="Tarif horaire en euros"
            />
          )}
          {accountType === "developer" && (
            <fieldset className={style.options}>
              <legend>Spécialités (2 maximum)</legend>
              {devSpecialities.map((sp) => (
                <label key={sp.value}>
                  <input
                    type="checkbox"
                    checked={specialities.includes(sp.value)}
                    onChange={() => toggleSpeciality(sp.value)}
                  />{" "}
                  {sp.label}
                </label>
              ))}
            </fieldset>
          )}
          {accountType === "developer" && (
            <fieldset className={style.options}>
              <legend>Stacks</legend>
              {stacks.map((st) => (
                <label key={st.id}>
                  <input
                    type="checkbox"
                    checked={selectedStacks.includes(st.id)}
                    onChange={() => toggleStack(st.id)}
                  />{" "}
                  {st.name}
                </label>
              ))}
            </fieldset>
          )}

          <label>
            <input
              type="checkbox"
              checked={hasAcceptedTerms}
              onChange={(event) => setHasAcceptedTerms(event.target.checked)}
            />{" "}
            J'accepte les{" "}
            <Link href="/legals" target="_blank">
              mentions légales
            </Link>{" "}
            et la{" "}
            <Link href="/legals/privacy" target="_blank">
              politique de confidentialité
            </Link>
          </label>

          {errorMessage && (
            <p role="alert" className={style.error}>
              {errorMessage}
            </p>
          )}
          <button type="submit" className={style.okButton} disabled={isLoading}>
            {isLoading ? "Creation d'un compte..." : "Créer votre compte"}
          </button>
          <p className={style.authLink}>
            Vous avez déjà compte ? <Link href="/login">Connexion</Link>
          </p>
        </form>
      </div>
    </section>
  );
}
