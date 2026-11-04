import { Devs, AuthUser, Stack } from "../../types/types";

const API_URL = `${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001"}/api`;

export async function getAllDevs(): Promise<Devs[]> {
  const response = await fetch(`${API_URL}/devs`);

  if (!response.ok) {
    throw new Error(
      `Impossible de récupérer les dévelopeurs(${response.status})`,
    );
  }

  return response.json();
}

export async function getDevById(id: number): Promise<Devs> {
  const response = await fetch(`${API_URL}/devs/${id}`);

  if (!response.ok) {
    throw new Error(`Développeur ${id} introuvable (${response.status})`);
  }
  return response.json();
}

export async function getAllAvailable(limit?: number): Promise<Devs[]> {
  const query = limit ? `?limit=${limit}` : "";
  const response = await fetch(`${API_URL}/devs/avail${query}`);

  if (!response.ok) {
    throw new Error(`Développeurs introuvables (${response.status})`);
  }
  return response.json();
}

export async function getAllStacks(): Promise<Stack[]> {
  const response = await fetch(`${API_URL}/stacks`);

  if (!response.ok) {
    throw new Error(`Stack introuvable (${response.status})`);
  }
  const data = await response.json();
  return data;
}

export async function getMe(): Promise<AuthUser | null> {
  const response = await fetch(`${API_URL}/auth/me`, {
    credentials: "include",
  });

  if (response.status === 401) {
    return null;
  }

  if (!response.ok) {
    throw new Error(`Utilisateur introuvable (${response.status})`);
  }
  return response.json();
}
