import type { Server, Socket } from "socket.io";
import { prisma } from "../models/index.ts";
import type { Message } from "../generated/prisma/client.ts";

async function saveMessage(message: {
  content: string;
  authorId: number;
  orderId: number;
}): Promise<Message> {
  return await prisma.message.create({
    data: {
      content: message.content,
      authorId: message.authorId,
      orderId: message.orderId,
    },
  });
}

export function registerMessageHandlers(io: Server, socket: Socket) {
  socket.on("order:join", async (orderId: number) => {
    socket.join(`order:${orderId}`);
    console.log(socket.id, "a rejoint", `order:${orderId}`);
    try {
      const history = await prisma.message.findMany({
        where: { orderId },
        orderBy: { createdAt: "asc" },
      });
      socket.emit("message:history", history);
    } catch (error) {
      console.error("History not loaded", error);
      socket.emit("message:error", "History not loaded");
    }
  });

  socket.on(
    "message:send",
    async ({ orderId, content }: { orderId: number; content: string }) => {
      try {
        const saved = await saveMessage({
          orderId,
          authorId: socket.data.userId,
          content,
        });
        io.to(`order:${orderId}`).emit("message:new", saved);
      } catch (error) {
        console.error("Message not saved", error);
        socket.emit("message:error", "Message not sent");
      }
    },
  );
}
