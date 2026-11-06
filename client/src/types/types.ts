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
  accountType: "client" | "developer";
};

export type Orders = {
  id: number;
  title: string;
  description: string;
  stackId: number;
  stack: Stack;
};
