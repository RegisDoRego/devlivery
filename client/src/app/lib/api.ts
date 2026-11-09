import {
  Devs,
  AuthenticatedUser,
  Stack,
  Orders,
  UpdateProfileData,
  Proposal,
} from "../../types/types";

export const API_URL = `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"}/api`;

export async function getAllDevs(): Promise<Devs[]> {
  const response = await fetch(`${API_URL}/developers`);

  if (!response.ok) {
    throw new Error(
      `Impossible de récupérer les développeurs(${response.status})`,
    );
  }

  return response.json();
}

export async function getDevById(id: number): Promise<Devs> {
  const response = await fetch(`${API_URL}/developers/${id}`);

  if (!response.ok) {
    throw new Error(`Développeur ${id} introuvable (${response.status})`);
  }
  return response.json();
}

export async function getAllStacks() {
  const response = await fetch(`${API_URL}/stacks`);

  if (!response.ok) {
    throw new Error(`Stack introuvable (${response.status})`);
  }
  const data = await response.json();
  return data;
}

export async function getAllAvailable(limit?: number): Promise<Devs[]> {
  const query = limit ? `?limit=${limit}` : "";
  const response = await fetch(`${API_URL}/developers/avail${query}`);

  if (!response.ok) {
    throw new Error(`Développeurs introuvables (${response.status})`);
  }
  return response.json();
}

export async function getOpenOrders(): Promise<Orders[]> {
  const response = await fetch(`${API_URL}/orders`, {
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error(
      `Impossible de récupérer les commandes(${response.status})`,
    );
  }
  return response.json();
}

export async function getOrderById(id: number): Promise<Orders> {
  const response = await fetch(`${API_URL}/orders/${id}`, {
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error(`Impossible de récupérer la commande(${response.status})`);
  }
  return response.json();
}

export async function proposeOnOrder(id: number): Promise<void> {
  const response = await fetch(`${API_URL}/orders/${id}/propose`, {
    method: "POST",
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error(`Impossible d'envoyer la proposition(${response.status})`);
  }
}

export async function getOrderProposals(id: number): Promise<Proposal[]> {
  const response = await fetch(`${API_URL}/orders/${id}/proposals`, {
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error(
      `Impossible de récupérer les propositions(${response.status})`,
    );
  }
  return response.json();
}

export async function acceptProposal(id: number): Promise<void> {
  const response = await fetch(`${API_URL}/proposals/${id}/accept`, {
    method: "PATCH",
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error(`Impossible d'accepter la proposition(${response.status})`);
  }
}

export async function declineProposal(id: number): Promise<void> {
  const response = await fetch(`${API_URL}/proposals/${id}/decline`, {
    method: "PATCH",
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error(`Impossible de refuser la proposition(${response.status})`);
  }
}

export async function getMyProfile(): Promise<Devs> {
  const response = await fetch(`${API_URL}/developers/me`, {
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error("Impossible de récupérer l'utilisateur connecté");
  }
  return response.json();
}

export async function updateMyProfile(data: UpdateProfileData): Promise<Devs> {
  const response = await fetch(`${API_URL}/developers/me`, {
    method: "PATCH",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    throw new Error("Impossible de mettre à jour vos informations");
  }

  return response.json();
}
