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
  priceHour?: string;
};

export type Client = {
  firstname: string;
  lastname: string;
};

export type Orders = {
  id: number;
  title: string;
  description: string;
  stackId: number;
  stack: Stack;
  client: Client;
  status:
    | "searching"
    | "in_progress"
    | "awaiting_validation"
    | "closed"
    | "cancelled";
};

export type Proposal = {
  id: number;
  orderId: number;
  developerName: string;
  priceHour: number;
  expiresAt: string; // a Date on the API side, a string once sent as JSON
};
