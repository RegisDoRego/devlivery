import { prisma } from "./models/index.ts";
import { app } from "./app.ts";
import { createServer } from "node:http";
import { io } from "./socket.ts";
import type { Request } from "express";
import { sessionMiddleware } from "./middlewares/session.middleware.ts";
import { registerMessageHandlers } from "./controllers/message.controller.ts";
import { startOrderSweeper } from "./lib/order-sweeper.ts";

export const httpServer = createServer(app);
io.attach(httpServer);

io.engine.use(sessionMiddleware);

io.use(async (socket, next) => {
  const { userId } = (socket.request as Request).session;

  if (!userId) {
    next(new Error("Unauthorized"));
    return;
  }

  try {
    const profile = await prisma.developerProfile.findUnique({
      where: { userId },
      select: { id: true },
    });
    socket.data.userId = userId;
    socket.data.isDeveloper = profile !== null;
    next();
  } catch {
    next(new Error("Unable to verify socket session"));
  }
});

io.on("connection", (socket) => {
  socket.join(`user:${socket.data.userId}`);
  if (socket.data.isDeveloper) socket.join("developers");
  registerMessageHandlers(io, socket);
});

const port = process.env.PORT || 3001;

httpServer.listen(port, () => {
  console.log(`Server started on port ${port}`);
  startOrderSweeper();
});
