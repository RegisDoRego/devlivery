import { io } from "../socket.ts";
import { prisma } from "../models/index.ts";

export type NotificationType =
  "message:new" | "order:status" | "order:proposal" | "order:validation";

export type NotificationInput = {
  type: NotificationType;
  orderId: number;
  text: string;
};

export async function notifyUser(userId: number, input: NotificationInput) {
  try {
    const notification = await prisma.notification.create({
      data: { userId, ...input },
    });
    io.to(`user:${userId}`).emit("notification", notification);
  } catch (error) {
    // The action itself already succeeded: a failed notification must not turn it into a 500
    console.error("Failed to persist notification", error);
  }
}

// Prévenir aussi l'auteur de l'action : il peut avoir plusieurs onglets ouverts.
export function notifyOrderUpdated(orderId: number, userIds: number[]) {
  const rooms = userIds.map((userId) => `user:${userId}`);
  io.to(rooms).emit("order:updated", { orderId });
}

// Seuls les développeurs connectés consultent la liste des commandes ouvertes.
export function notifyOpenOrdersUpdated(orderId: number) {
  io.to("developers").emit("orders:open-updated", { orderId });
}

export function notifyDeveloperUpdated(userId: number) {
  io.to(`user:${userId}`).emit("developer:updated");
}

// Les autres onglets (et la cloche) rechargent leur liste quand des notifications sont lues
export function notifyNotificationsRead(userId: number) {
  io.to(`user:${userId}`).emit("notifications:updated");
}
