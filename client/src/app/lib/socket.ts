import { io } from "socket.io-client";

export const socket = io(
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001",
  {
    withCredentials: true,
    autoConnect: false, // L'utilisateur doit être connecté pour accéder à la session
  },
);
