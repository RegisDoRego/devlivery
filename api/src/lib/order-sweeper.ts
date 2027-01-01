import { prisma } from "../models/index.ts";
import { notifyOrderUpdated, notifyUser } from "./notify.ts";
import { confirmOrder, releaseHold } from "./payment.ts";

const MINUTE = 60 * 1000;
export const READ_DELAY_MS = 15 * MINUTE; // après lecture de la notification
export const DELIVERY_DELAY_MS = 24 * 60 * MINUTE; // après la livraison, même sans lecture
const SWEEP_INTERVAL_MS = MINUTE / 2;

const ago = (ms: number) => new Date(Date.now() - ms);

// Moment de la validation automatique : 24 h après la livraison, ou 15 min après la lecture si c'est plus tôt
export function getAutoConfirmAt(deliveredAt: Date, readAt: Date | null) {
  const afterDelivery = deliveredAt.getTime() + DELIVERY_DELAY_MS;
  if (!readAt) return new Date(afterDelivery);
  return new Date(Math.min(afterDelivery, readAt.getTime() + READ_DELAY_MS));
}

// Valide à la place du client les commandes dont le délai est écoulé
export async function confirmExpiredOrders() {
  const orders = await prisma.order.findMany({
    where: {
      status: "awaiting_validation",
      // « captured » : débitée lors d'un essai précédent, mais pas encore clôturée
      payment: { status: { in: ["authorized", "captured"] } },
      OR: [
        {
          notifications: {
            some: {
              type: "order:validation",
              readAt: { lte: ago(READ_DELAY_MS) },
            },
          },
        },
        { deliveredAt: { lte: ago(DELIVERY_DELAY_MS) } },
      ],
    },
    include: { developer: { select: { userId: true } } },
  });

  for (const order of orders) {
    try {
      // false : le client vient de valider lui-même
      if (!(await confirmOrder(order.id))) continue;

      const userIds = [
        order.clientId,
        ...(order.developer ? [order.developer.userId] : []),
      ];
      for (const userId of userIds) {
        await notifyUser(userId, {
          type: "order:status",
          orderId: order.id,
          text: `« ${order.title} » a été validée automatiquement, le paiement est effectué`,
        });
      }
      notifyOrderUpdated(order.id, userIds);
    } catch (error) {
      // Une commande en échec ne doit pas bloquer les suivantes : nouvel essai au prochain passage
      console.error(`Failed to confirm order ${order.id}`, error);
    }
  }
}

// Réessaie de libérer les empreintes des commandes annulées (échec chez Stripe, webhook perdu)
export async function releaseForgottenHolds() {
  const payments = await prisma.payment.findMany({
    where: {
      status: "authorized",
      // Une minute de marge : le webhook est peut-être en route
      order: { status: "cancelled", updatedAt: { lte: ago(MINUTE) } },
    },
  });
  for (const { orderId } of payments) await releaseHold(orderId);
}

export function startOrderSweeper() {
  let isRunning = false;

  setInterval(async () => {
    if (isRunning) return; // le passage précédent n'est pas terminé
    isRunning = true;
    try {
      await confirmExpiredOrders();
      await releaseForgottenHolds();
    } catch (error) {
      // Sans ce catch, une base injoignable arrêterait toute l'API
      console.error("Order sweep failed", error);
    } finally {
      isRunning = false;
    }
  }, SWEEP_INTERVAL_MS);
}
