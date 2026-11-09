import { Server } from "socket.io";

export const io = new Server({
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    credentials: true,
  },
});
