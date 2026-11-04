import type { AuthenticatedUser } from "../../types/types";
import { API_URL } from "./api";

export async function getAuthenticatedUser(): Promise<AuthenticatedUser> {
  // On appelle la fonction auth/me
  const response = await fetch(`${API_URL}/auth/me`, {
    //on transmet bien les cookies de session
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error("Impossible de récupérer l'utilisateur connecté");
  }

  return response.json();
}
