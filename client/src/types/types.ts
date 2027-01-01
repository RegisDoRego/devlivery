export type Devs = {
  id: number;
  priceHour: number;
  availability: "available" | "unavailable";
  user: {
    firstname: string;
    lastname: string;
  };
  specialities: { speciality: string }[];
  stacks: { stack: { id: number; name: string } }[];
};

export type Stack = {
  id: number;
  name: string;
};
export type AuthenticatedUser = {
  id: number;
  firstname: string;
  lastname: string;
  email: string;
  hasDeveloperProfile: boolean;
  role: "client" | "developer";
  availability?: "available" | "unavailable";
  priceHour?: number;
};

export type Client = {
  firstname: string;
  lastname: string;
};

// Statuts d'une commande, comme l'enum OrderStatus de Prisma
export type OrderStatus =
  "searching" | "in_progress" | "awaiting_validation" | "closed" | "cancelled";

// Motifs d'annulation, comme l'enum CancelReason de Prisma
export type CancelReason =
  "client_cancelled" | "no_developer" | "payment_failed";

export type Orders = {
  id: number;
  title: string;
  description: string;
  stackId: number;
  status: OrderStatus;
  stack: Stack;
  client: Client;
  hasPendingProposal?: boolean;
  canComplete?: boolean;
  canValidate?: boolean;
  canCancel?: boolean;
  canChat?: boolean; // envoyé seulement par GET /orders/:id
  canPropose?: boolean;
  unpaidProposal?: { id: number; priceHour: number } | null; // demande directe à payer
  autoConfirmAt?: string | null; // validation automatique, pour le client seulement
  price: string | null; // Decimal Prisma, envoyé en texte ; fixé au démarrage
  cancelReason: CancelReason | null;
  isOpen: boolean;
};

export type Proposal = {
  id: number;
  orderId: number;
  developerName: string;
  priceHour: number;
};

export type UpdateProfileData = {
  priceHour: number;
  specialities: string[];
  stacks: number[];
};

// Une commande vue du tableau de bord développeur (GET /developers/me/orders)
export type DeveloperOrder = {
  id: number;
  title: string;
  status: OrderStatus;
  stack: Stack;
  client: { name: string }; // « Léa M. », jamais le nom complet
  // Ses propositions en attente : demande d'un client ou sa propre candidature
  pendingProposals: {
    id: number;
    initiatedBy: "client" | "developer";
    priceHour: number; // Tarif horaire entier, comme dans Prisma
  }[];
};

// Une commande vue du tableau de bord client (GET /orders/mine)
export type ClientOrder = {
  id: number;
  title: string;
  status: OrderStatus;
  isOpen: boolean;
  price: string | null; // Decimal Prisma, envoyé en texte ; fixé à l'acceptation
  createdAt: string;
  stack: Stack;
  developer: { user: { firstname: string; lastname: string } } | null;
  _count: { proposals: number }; // propositions en attente
  cancelReason: CancelReason | null;
  payment: { status: "authorized" | "captured" | "released" | "failed" } | null;
};

export type AppNotification = {
  id: number;
  type: "message:new" | "order:status" | "order:proposal" | "order:validation";
  orderId: number;
  text: string;
  readAt: string | null;
  createdAt: string;
};
