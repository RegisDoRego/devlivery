import { prisma } from "../models/index.ts";
import { stripe } from "./stripe.ts";

// Libère l'empreinte d'une commande refusée ou annulée, s'il y en a une.
// À appeler après la transaction : un appel à Stripe ne peut pas être annulé avec elle.
export async function releaseHold(orderId: number) {
  try {
    const payment = await prisma.payment.findUnique({ where: { orderId } });
    if (payment?.status !== "authorized") return;

    // Le statut passe à « released » à la réception du webhook payment_intent.canceled
    await stripe.paymentIntents.cancel(payment.stripePaymentIntentId);
  } catch (error) {
    // La commande est déjà annulée : un échec chez Stripe ne doit pas renvoyer une 500
    console.error(`Failed to release the hold of order ${orderId}`, error);
  }
}
