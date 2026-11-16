import { io } from "../socket.ts";

export type Notification = {
  type: "message:new" | "order:status" | "order:proposal";
  orderId: number;
  text: string;
  createdAt: Date;
};

export function notifyUser(userId: number, notification: Notification) {
  io.to(`user:${userId}`).emit("notification", notification);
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
