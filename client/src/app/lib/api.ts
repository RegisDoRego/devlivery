import {
  Devs,
  Stack,
  Orders,
  UpdateProfileData,
  Proposal,
  DeveloperOrder,
  ClientOrder,
  AppNotification,
} from "../../types/types";
import { APIError } from "@/types/api";

export const API_URL = `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"}/api`;

export async function getMe() {
  const response = await fetch(`${API_URL}/auth/me`, {
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error("Impossible de récupérer votre compte");
  }

  return response.json();
}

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

export async function getAllStacks(): Promise<Stack[]> {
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
    throw new Error(
      await apiErrorMessage(response, "Impossible d'envoyer la proposition"),
    );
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

export async function declineProposal(id: number): Promise<void> {
  const response = await fetch(`${API_URL}/proposals/${id}/decline`, {
    method: "PATCH",
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error(
      await apiErrorMessage(response, "Impossible de refuser la proposition"),
    );
  }
}

export async function acceptDirectOffer(id: number): Promise<void> {
  const response = await fetch(`${API_URL}/offers/${id}/accept`, {
    method: "PATCH",
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error(
      await apiErrorMessage(response, "Impossible d'accepter la proposition"),
    );
  }
}

export async function declineDirectOffer(id: number): Promise<void> {
  const response = await fetch(`${API_URL}/offers/${id}/decline`, {
    method: "PATCH",
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error(
      await apiErrorMessage(response, "Impossible de refuser la proposition"),
    );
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
    throw new Error(
      await apiErrorMessage(
        response,
        "Impossible de mettre à jour votre profil",
      ),
    );
  }

  return response.json();
}

export async function createMyProfile(data: UpdateProfileData): Promise<Devs> {
  const response = await fetch(`${API_URL}/developers/me`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    throw new Error(
      await apiErrorMessage(
        response,
        "Impossible de créer votre profil développeur",
      ),
    );
  }

  return response.json();
}

export async function getMyClientOrders(): Promise<ClientOrder[]> {
  const response = await fetch(`${API_URL}/orders/mine`, {
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error(
      `Impossible de récupérer vos commandes (${response.status})`,
    );
  }
  return response.json();
}

export async function getMyDeveloperOrders(): Promise<DeveloperOrder[]> {
  const response = await fetch(`${API_URL}/developers/me/orders`, {
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error(
      `Impossible de récupérer vos commandes (${response.status})`,
    );
  }
  return response.json();
}

// Message d'erreur renvoyé par l'API ({ error, status }), ou un message par défaut
async function apiErrorMessage(response: Response, fallback: string) {
  try {
    const body: APIError = await response.json();
    return body.error || fallback;
  } catch {
    // La réponse n'était pas du JSON
    return fallback;
  }
}

export async function updateMyAccount(data: {
  firstname: string;
  lastname: string;
  email: string;
  currentPassword?: string;
}): Promise<{ firstname: string; lastname: string; email: string }> {
  const response = await fetch(`${API_URL}/users/me`, {
    method: "PATCH",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    throw new Error(
      await apiErrorMessage(
        response,
        "Impossible de mettre à jour votre compte",
      ),
    );
  }
  return response.json();
}

export async function changeMyPassword(data: {
  currentPassword: string;
  newPassword: string;
  confirm: string;
}): Promise<void> {
  const response = await fetch(`${API_URL}/users/me/password`, {
    method: "PUT",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    throw new Error(
      await apiErrorMessage(response, "Impossible de modifier le mot de passe"),
    );
  }
}

export async function createOrder(input: {
  title: string;
  description: string;
  stackId: number;
}): Promise<Orders> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}/orders`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
  } catch {
    throw new Error("Impossible de contacter le serveur");
  }

  if (!response.ok) {
    const error: APIError = await response.json();
    throw new Error(error.error);
  }
  return response.json();
}

// Demande directe : crée une commande réservée à un développeur et lui envoie la proposition
export async function createDirectOffer(
  devId: number,
  input: { title: string; description: string; stackId: number },
): Promise<{ orderId: number; proposalId: number }> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}/proposals/${devId}`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
  } catch {
    throw new Error("Impossible de contacter le serveur");
  }

  if (!response.ok) {
    throw new Error(
      await apiErrorMessage(response, "Impossible d'envoyer la demande"),
    );
  }
  return response.json();
}

export async function completeOrder(id: number): Promise<void> {
  const response = await fetch(`${API_URL}/orders/${id}/complete`, {
    method: "PATCH",
    credentials: "include",
  });
  if (!response.ok)
    throw new Error(
      await apiErrorMessage(response, "Impossible de terminer la commande"),
    );
}

export async function validateOrder(id: number): Promise<void> {
  const response = await fetch(`${API_URL}/orders/${id}/validate`, {
    method: "PATCH",
    credentials: "include",
  });
  if (!response.ok)
    throw new Error(
      await apiErrorMessage(response, "Impossible de valider la commande"),
    );
}

export async function cancelOrder(id: number): Promise<void> {
  const response = await fetch(`${API_URL}/orders/${id}/cancel`, {
    method: "PATCH",
    credentials: "include",
  });
  if (!response.ok)
    throw new Error(
      await apiErrorMessage(response, "Impossible d'annuler la commande"),
    );
}

export async function withdrawProposal(id: number): Promise<void> {
  const response = await fetch(`${API_URL}/orders/${id}/withdraw`, {
    method: "PATCH",
    credentials: "include",
  });
  if (!response.ok)
    throw new Error(
      await apiErrorMessage(response, "Impossible d'annuler la commande"),
    );
}

export async function getNotifications(): Promise<{
  notifications: AppNotification[];
  unreadCount: number;
}> {
  const response = await fetch(`${API_URL}/notifications`, {
    credentials: "include",
  });
  if (!response.ok)
    throw new Error(
      await apiErrorMessage(
        response,
        "Impossible de récupérer vos notifications",
      ),
    );
  return response.json();
}

export async function markNotificationRead(id: number): Promise<void> {
  const response = await fetch(`${API_URL}/notifications/${id}/read`, {
    method: "PATCH",
    credentials: "include",
  });
  if (!response.ok)
    throw new Error(
      await apiErrorMessage(
        response,
        "Impossible de marquer la notification comme lue",
      ),
    );
}

export async function markOrderNotificationsRead(
  orderId: number,
): Promise<void> {
  const response = await fetch(
    `${API_URL}/notifications/read?orderId=${orderId}`,
    { method: "PATCH", credentials: "include" },
  );
  if (!response.ok)
    throw new Error(
      await apiErrorMessage(
        response,
        "Impossible de marquer les notifications comme lues",
      ),
    );
}

export async function markAllNotificationsRead(): Promise<void> {
  const response = await fetch(`${API_URL}/notifications/read`, {
    method: "PATCH",
    credentials: "include",
  });
  if (!response.ok)
    throw new Error(
      await apiErrorMessage(
        response,
        "Impossible de marquer les notifications comme lues",
      ),
    );
}

export async function createCheckout(proposalId: number): Promise<string> {
  const response = await fetch(`${API_URL}/proposals/${proposalId}/checkout`, {
    method: "POST",
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error(
      await apiErrorMessage(response, "Impossible d'ouvrir le paiement"),
    );
  }
  const { url }: { url: string } = await response.json();
  return url;
}
