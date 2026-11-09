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
