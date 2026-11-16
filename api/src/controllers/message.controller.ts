import type { Server, Socket } from "socket.io";
import { prisma } from "../models/index.ts";
import type { OrderStatus } from "../generated/prisma/client.ts";
import { notifyUser } from "../lib/notify.ts";

async function saveMessage(message: {
  content: string;
  authorId: number;
  orderId: number;
}) {
  return await prisma.message.create({
    data: {
      content: message.content,
      authorId: message.authorId,
      orderId: message.orderId,
    },
    include: { author: { select: { firstname: true, lastname: true } } },
  });
}

// CDC UC17: the thread opens when the order starts, stays readable once closed, and takes new messages only while the work goes on
export const READ_STATUSES = [
  "in_progress",
  "awaiting_validation",
  "closed",
] as const;
const WRITE_STATUSES = ["in_progress", "awaiting_validation"] as const;

// Also used by GET /orders/:id so the page shows the chat under the same rule as the socket
export async function canAccessOrder(
  userId: number,
  orderId: number,
  statuses: readonly OrderStatus[],
) {
  return prisma.order.findFirst({
    where: {
      id: orderId,
      status: { in: [...statuses] },
      OR: [{ clientId: userId }, { developer: { userId } }],
    },
    include: { developer: { select: { userId: true } } },
  });
}

// Only "Firstname L." leaves the server: the full last name is never sent (RG13)
function toChatMessage(message: {
  id: number;
  authorId: number;
  content: string;
  createdAt: Date;
  author: { firstname: string; lastname: string };
}) {
  return {
    id: message.id,
    authorId: message.authorId,
    content: message.content,
    createdAt: message.createdAt,
    authorName: `${message.author.firstname} ${message.author.lastname.charAt(0).toUpperCase()}.`,
  };
}

export function registerMessageHandlers(io: Server, socket: Socket) {
  socket.on("order:join", async (orderId: number) => {
    try {
      if (!(await canAccessOrder(socket.data.userId, orderId, READ_STATUSES))) {
        socket.emit("message:error", "Access denied");
        return;
      }
      socket.join(`order:${orderId}`);
      console.log(socket.id, "a rejoint", `order:${orderId}`);
      const history = await prisma.message.findMany({
        where: { orderId },
        orderBy: { createdAt: "asc" },
        include: { author: { select: { firstname: true, lastname: true } } },
      });
      socket.emit("message:history", history.map(toChatMessage));
    } catch (error) {
      console.error("History not loaded", error);
      socket.emit("message:error", "History not loaded");
    }
  });

  socket.on(
    "message:send",
    async ({ orderId, content }: { orderId: number; content: string }) => {
      try {
        const order = await canAccessOrder(
          socket.data.userId,
          orderId,
          WRITE_STATUSES,
        );
        if (!order) {
          socket.emit("message:error", "Access denied");
          return;
        }
        const saved = await saveMessage({
          orderId,
          authorId: socket.data.userId,
          content,
        });
        const recipientId =
          order.clientId === socket.data.userId
            ? order.developer?.userId
            : order.clientId;

        if (recipientId) {
          notifyUser(recipientId, {
            type: "message:new",
            orderId,
            text: `Nouveau message de ${toChatMessage(saved).authorName}`,
            createdAt: new Date(),
          });
        }
        io.to(`order:${orderId}`).emit("message:new", toChatMessage(saved));
      } catch (error) {
        console.error("Message not saved", error);
        socket.emit("message:error", "Message not sent");
      }
    },
  );

  socket.on("order:leave", (orderId: number) => {
    socket.leave(`order:${orderId}`);
  });
}
