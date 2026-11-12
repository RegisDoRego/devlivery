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

export type Orders = {
  id: number;
  title: string;
  description: string;
  stackId: number;
  status: OrderStatus;
  stack: Stack;
  client: Client;
  canChat?: boolean; // envoyé seulement par GET /orders/:id
  canPropose?: boolean;
  canCancel?: boolean;
};

export type Proposal = {
  id: number;
  orderId: number;
  developerName: string;
  priceHour: number;
  expiresAt: string; // a Date on the API side, a string once sent as JSON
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
  // Ses propositions encore valables : demande d'un client ou sa propre candidature
  pendingProposals: {
    id: number;
    initiatedBy: "client" | "developer";
    priceHour: string; // Decimal Prisma, envoyé en texte
    expiresAt: string;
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
};
