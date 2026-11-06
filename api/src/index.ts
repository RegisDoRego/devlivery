import { app } from "./app.ts";
import { createServer } from "node:http";
import { Server } from "socket.io";
import type { Request } from "express";
import { sessionMiddleware } from "./middlewares/session.middleware.ts";
import { registerMessageHandlers } from "./controllers/message.controller.ts";

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    credentials: true,
  },
});

io.engine.use(sessionMiddleware);

io.use((socket, next) => {
  const { userId } = (socket.request as Request).session;

  if (!userId) {
    next(new Error("Unauthorized"));
    return;
  }

  socket.data.userId = userId;
  next();
});

io.on("connection", (socket) => {
  console.log("Client connected", socket.id);
  registerMessageHandlers(io, socket);
});

const port = process.env.PORT || 3001;

httpServer.listen(port, () => {
  console.log(`Server started on port ${port}`);
});
