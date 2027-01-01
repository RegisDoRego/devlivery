import { prisma } from "../models/index.ts";
import { stripe } from "./stripe.ts";
import { ConflictError } from "./errors.ts";

// Libère l'empreinte d'une commande refusée ou annulée, s'il y en a une.
// À appeler après la transaction : un appel à Stripe ne peut pas être annulé avec elle.
export async function releaseHold(orderId: number) {
  try {
    const payment = await prisma.payment.findUnique({ where: { orderId } });
    if (payment?.status !== "authorized") return;

    const intentId = payment.stripePaymentIntentId;
    const intent = await stripe.paymentIntents.retrieve(intentId);
    if (intent.status === "requires_capture") {
      // Le statut passe à « released » à la réception du webhook payment_intent.canceled
      await stripe.paymentIntents.cancel(intentId);
    } else if (intent.status === "canceled") {
      // Déjà libérée chez Stripe, mais le webhook n'est jamais arrivé
      await prisma.payment.updateMany({
        where: { id: payment.id, status: "authorized" },
        data: { status: "released" },
      });
    }
  } catch (error) {
    // La commande est déjà annulée : un échec chez Stripe ne doit pas renvoyer une 500
    console.error(`Failed to release the hold of order ${orderId}`, error);
  }
}

// Débite le client puis clôture la commande. Renvoie false si elle n'attend pas (ou plus) de validation.
// Partagée par le bouton du client et, à l'étape 7, par la validation automatique.
export async function confirmOrder(orderId: number) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { payment: true },
  });
  if (order?.status !== "awaiting_validation") return false;
  if (!order.payment) throw new ConflictError("Order has not been paid");

  const intentId = order.payment.stripePaymentIntentId;

  // L'état chez Stripe fait foi : un essai précédent a pu débiter sans clôturer la commande
  const intent = await stripe.paymentIntents.retrieve(intentId);
  if (intent.status === "requires_capture") {
    // Même clé = même débit : deux appels simultanés ne débitent qu'une fois
    await stripe.paymentIntents.capture(
      intentId,
      {},
      { idempotencyKey: `capture-${intentId}` },
    );
  } else if (intent.status !== "succeeded") {
    throw new ConflictError("Payment can no longer be captured");
  }

  // Le paiement passe à « captured » à la réception du webhook payment_intent.succeeded
  const { count } = await prisma.order.updateMany({
    where: { id: orderId, status: "awaiting_validation" },
    data: { status: "closed", completedAt: new Date() },
  });
  return count === 1;
}
