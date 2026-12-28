import z from "zod";
import type { Request, Response } from "express";
import { prisma } from "../models/index.ts";
import { NotFoundError } from "../lib/errors.ts";
import { notifyNotificationsRead } from "../lib/notify.ts";

// GET /notifications récupère les 20 dernières notifications et compte le nombre de non-lues
export async function getMyNotifications(req: Request, res: Response) {
  const userId = req.session.userId!;
  const [notifications, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
    prisma.notification.count({ where: { userId, readAt: null } }),
  ]);
  res.json({ notifications, unreadCount });
}

// PATCH /notifications/:id/read
export async function markAsRead(req: Request, res: Response) {
  const { id } = z
    .object({ id: z.coerce.number().int().positive() })
    .parse(req.params);
  // Filtrage par userId pour éviter d'agir sur les notifications d'un autre utilisateur
  const { count } = await prisma.notification.updateMany({
    where: { id, userId: req.session.userId!, readAt: null },
    data: { readAt: new Date() },
  });
  if (count === 0) {
    const exists = await prisma.notification.findFirst({
      where: { id, userId: req.session.userId! },
    });
    if (!exists) throw new NotFoundError("Notification not found");
  } else {
    notifyNotificationsRead(req.session.userId!);
  }
  res.status(204).end();
}

// PATCH /notifications/read Marquer tout comme lu
export async function markAllAsRead(req: Request, res: Response) {
  const { orderId } = z
    .object({ orderId: z.coerce.number().int().positive().optional() })
    .parse(req.query);
  const { count } = await prisma.notification.updateMany({
    where: {
      userId: req.session.userId!,
      readAt: null,
      // Spread conditionnel : exactOptionalPropertyTypes interdit orderId: undefined
      ...(orderId && { orderId }),
    },
    data: { readAt: new Date() },
  });
  if (count > 0) notifyNotificationsRead(req.session.userId!);
  res.status(204).end();
}
