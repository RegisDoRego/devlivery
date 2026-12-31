import type { Request, Response } from "express";
import type Stripe from "stripe";
import { prisma } from "../models/index.ts";
import { stripe, webhookSecret } from "../lib/stripe.ts";
import { BadRequestError, ConflictError } from "../lib/errors.ts";
import {
  notifyUser,
  notifyOrderUpdated,
  notifyOpenOrdersUpdated,
} from "../lib/notify.ts";

// Appelée par Stripe, pas par le navigateur : pas de session, la signature fait foi
export async function stripeWebhook(req: Request, res: Response) {
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      req.headers["stripe-signature"] ?? "",
      webhookSecret,
    );
  } catch {
    throw new BadRequestError("Invalid Stripe signature");
  }

  // Une erreur ici renvoie une 500 : Stripe renverra l'événement plus tard
  switch (event.type) {
    case "checkout.session.completed":
      await onCheckoutCompleted(event.data.object);
      break;
    case "payment_intent.succeeded":
      await onPaymentCaptured(event.data.object.id);
      break;
    case "payment_intent.canceled":
      await onHoldReleased(event.data.object.id);
      break;
  }

  res.status(200).json({ received: true });
}

async function onCheckoutCompleted(session: Stripe.Checkout.Session) {
  const proposalId = Number(session.metadata?.proposalId);
  const intentId =
    typeof session.payment_intent === "string"
      ? session.payment_intent
      : session.payment_intent?.id;
  // Session qui ne vient pas de createCheckout (ex. « stripe trigger »)
  if (!Number.isInteger(proposalId) || !intentId) return;

  const isRecorded = async () =>
    (await prisma.payment.findUnique({
      where: { stripePaymentIntentId: intentId },
    })) !== null;
  if (await isRecorded()) return; // événement déjà traité

  // L'état actuel chez Stripe, et non celui du moment où l'événement a été créé
  const intent = await stripe.paymentIntents.retrieve(intentId);
  if (intent.status !== "requires_capture") return;

  try {
    await applyHold(proposalId, intentId);
  } catch (error) {
    if (!(error instanceof ConflictError)) throw error;
    if (await isRecorded()) return; // même événement traité en parallèle

    // Commande prise, annulée ou déjà payée entre-temps : on libère l'empreinte
    await stripe.paymentIntents.cancel(intentId);
    await notifyHoldRefused(proposalId);
  }
}

// Enregistre l'empreinte et fait avancer la commande, ou lève une ConflictError
async function applyHold(proposalId: number, intentId: string) {
  const proposal = await prisma.proposal.findUnique({
    where: { id: proposalId },
    include: { order: true, developer: { select: { userId: true } } },
  });
  if (!proposal) throw new ConflictError("Proposal no longer exists");

  if (proposal.initiatedBy === "developer") {
    await startOpenOrder(proposal, intentId);
  } else {
    await sendDirectOffer(proposal, intentId);
  }
}

type HeldProposal = {
  id: number;
  orderId: number;
  developerId: number;
  priceHour: number;
  order: { title: string; clientId: number };
  developer: { userId: number };
};

// Commande ouverte : payer revient à choisir ce développeur, la commande démarre
async function startOpenOrder(proposal: HeldProposal, intentId: string) {
  const { order, orderId } = proposal;

  const declinedProposals = await prisma.$transaction(async (tx) => {
    // Condition dans le where : si deux paiements arrivent en même temps, un seul passe
    const { count } = await tx.order.updateMany({
      where: { id: orderId, isOpen: true, status: "searching" },
      data: {
        developerId: proposal.developerId,
        status: "in_progress",
        isOpen: false,
        price: proposal.priceHour,
        startedAt: new Date(),
      },
    });
    if (count === 0) {
      throw new ConflictError("Order is no longer open"); // annule la transaction
    }

    const developer = await tx.developerProfile.findUnique({
      where: { id: proposal.developerId },
    });
    if (!developer || developer.availability !== "available") {
      throw new ConflictError("Developer is not available");
    }

    // Le statut est revérifié au moment d'écrire : un refus peut être arrivé entre-temps.
    const answer = await tx.proposal.updateMany({
      where: { id: proposal.id, status: "pending" },
      data: { status: "accepted", respondedAt: new Date() },
    });
    if (answer.count === 0)
      throw new ConflictError("Proposal is no longer pending");

    await tx.payment.create({
      data: { orderId, stripePaymentIntentId: intentId, status: "authorized" },
    });

    // Les autres propositions en attente sur cette commande sont refusées.
    const others = await tx.proposal.findMany({
      where: { orderId, status: "pending" },
      include: { developer: { select: { userId: true } } },
    });
    await tx.proposal.updateMany({
      where: { orderId, status: "pending" },
      data: { status: "declined", respondedAt: new Date() },
    });
    return others;
  });

  for (const other of declinedProposals) {
    await notifyUser(other.developer.userId, {
      type: "order:status",
      orderId,
      text: `Un autre développeur a été choisi pour « ${order.title} »`,
    });
  }
  await notifyUser(proposal.developer.userId, {
    type: "order:status",
    orderId,
    text: `Votre proposition sur « ${order.title} » a été acceptée`,
  });
  notifyOrderUpdated(orderId, [
    order.clientId,
    proposal.developer.userId,
    ...declinedProposals.map((other) => other.developer.userId),
  ]);
  notifyOpenOrdersUpdated(orderId);
}

// Demande directe : la commande attend toujours la réponse du développeur, prévenu seulement maintenant
async function sendDirectOffer(proposal: HeldProposal, intentId: string) {
  const { order, orderId } = proposal;

  await prisma.$transaction(async (tx) => {
    // Modifier la commande en premier fait attendre un paiement, un refus ou une annulation simultanés
    const { count } = await tx.order.updateMany({
      where: {
        id: orderId,
        isOpen: false,
        status: "searching",
        developerId: null,
      },
      data: { status: "searching" },
    });
    if (count === 0) throw new ConflictError("Order is no longer available");

    const existing = await tx.payment.findUnique({ where: { orderId } });
    if (existing) throw new ConflictError("Order already has a payment");

    await tx.payment.create({
      data: { orderId, stripePaymentIntentId: intentId, status: "authorized" },
    });
  });

  await notifyUser(proposal.developer.userId, {
    type: "order:proposal",
    orderId,
    text: `Nouvelle demande directe : « ${order.title} » (${proposal.priceHour} € / h)`,
  });
  notifyOrderUpdated(orderId, [order.clientId, proposal.developer.userId]);
}

async function notifyHoldRefused(proposalId: number) {
  const proposal = await prisma.proposal.findUnique({
    where: { id: proposalId },
    include: { order: true },
  });
  if (!proposal) return;

  await notifyUser(proposal.order.clientId, {
    type: "order:status",
    orderId: proposal.orderId,
    text: `Votre paiement pour « ${proposal.order.title} » a été annulé : la commande est déjà payée ou n'est plus disponible`,
  });
  notifyOrderUpdated(proposal.orderId, [proposal.order.clientId]);
}

async function onPaymentCaptured(intentId: string) {
  await prisma.payment.updateMany({
    where: { stripePaymentIntentId: intentId, status: "authorized" },
    data: { status: "captured" },
  });
}

// Empreinte annulée par nous (refus, annulation) ou expirée chez Stripe
async function onHoldReleased(intentId: string) {
  const payment = await prisma.payment.findUnique({
    where: { stripePaymentIntentId: intentId },
    include: {
      order: {
        include: {
          developer: { select: { userId: true } },
          proposals: {
            where: { status: "pending" },
            include: { developer: { select: { userId: true } } },
          },
        },
      },
    },
  });
  if (!payment) return; // empreinte jamais enregistrée (voir onCheckoutCompleted)
  const { order } = payment;

  const wasCancelled = await prisma.$transaction(async (tx) => {
    const released = await tx.payment.updateMany({
      where: { id: payment.id, status: "authorized" },
      data: { status: "released" },
    });
    if (released.count === 0) return false; // événement déjà traité

    // Commande encore active : l'empreinte a expiré, elle n'est donc plus payée
    const { count } = await tx.order.updateMany({
      where: {
        id: order.id,
        status: { in: ["searching", "in_progress", "awaiting_validation"] },
      },
      data: {
        status: "cancelled",
        isOpen: false,
        cancelReason: "payment_failed",
      },
    });
    if (count === 0) return false; // déjà annulée : rien d'autre à faire

    await tx.proposal.updateMany({
      where: { orderId: order.id, status: "pending" },
      data: { status: "declined", respondedAt: new Date() },
    });
    return true;
  });
  if (!wasCancelled) return;

  const userIds = [
    order.clientId,
    ...(order.developer ? [order.developer.userId] : []),
    ...order.proposals.map((proposal) => proposal.developer.userId),
  ];
  for (const userId of userIds) {
    await notifyUser(userId, {
      type: "order:status",
      orderId: order.id,
      text: `« ${order.title} » a été annulée : le paiement a expiré`,
    });
  }
  notifyOrderUpdated(order.id, userIds);
}
