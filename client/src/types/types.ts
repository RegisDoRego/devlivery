export type Devs = {
  id: number;
  priceHour: string;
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
  client: { firstname: string; lastname: string };
  canChat?: boolean; // envoyé seulement par GET /orders/:id
};
