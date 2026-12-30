import type { Request, Response } from "express";
import { stripe } from "../lib/stripe.ts";
import { prisma } from "../models/index.ts";
import {
  NotFoundError,
  UnauthorizedError,
  ForbiddenError,
  ConflictError,
} from "../lib/errors.ts";
import { z } from "zod";
import {
  notifyUser,
  notifyOrderUpdated,
  notifyOpenOrdersUpdated,
} from "../lib/notify.ts";

async function findPendingDevOffer(proposalId: number, userId: number) {
  const proposal = await prisma.proposal.findUnique({
    where: { id: proposalId },
    include: {
      order: true,
      developer: { select: { userId: true } },
    },
  });

  if (!proposal) {
    throw new NotFoundError("Proposal not found");
  }
  // Seul le client propriétaire de la commande peut répondre
  if (proposal.order.clientId !== userId) {
    throw new ForbiddenError("User cannot answer this proposal");
  }
  // Un client ne répond qu'aux offres envoyées par un dev.
  if (proposal.initiatedBy !== "developer") {
    throw new ForbiddenError("Only the developer can answer this proposal");
  }
  if (proposal.status !== "pending") {
    throw new ConflictError("Proposal is no longer pending");
  }
  return proposal;
}

export async function declineOffer(req: Request, res: Response) {
  const userId = req.session.userId;

  if (!userId) {
    throw new UnauthorizedError("User not authenticated");
  }

  const proposalIdSchema = z.object({
    id: z.coerce.number().int().positive(),
  });

  const { id } = await proposalIdSchema.parseAsync(req.params);

  const proposal = await findPendingDevOffer(id, userId);
  // Avec updateMany, on prévient les demandes simultanées éventuelles.
  const { count } = await prisma.proposal.updateMany({
    where: { id: proposal.id, status: "pending" },
    data: { status: "declined", respondedAt: new Date() },
  });

  if (count === 0) {
    throw new ConflictError("Proposal is no longer pending");
  }

  await notifyUser(proposal.developer.userId, {
    type: "order:status",
    orderId: proposal.orderId,
    text: `Votre proposition sur « ${proposal.order.title} » a été refusée`,
  });
  notifyOrderUpdated(proposal.orderId, [userId, proposal.developer.userId]);
  res.status(200).json({ message: "Proposal declined" });
}

export async function acceptOffer(req: Request, res: Response) {
  const userId = req.session.userId;

  if (!userId) {
    throw new UnauthorizedError("User not authenticated");
  }

  const proposalIdSchema = z.object({
    id: z.coerce.number().int().positive(),
  });

  const { id } = await proposalIdSchema.parseAsync(req.params);

  const proposal = await findPendingDevOffer(id, userId);
  if (!proposal.order.isOpen || proposal.order.status !== "searching") {
    throw new ConflictError("Order is no longer open");
  }

  const declinedProposals = await prisma.$transaction(async (tx) => {
    // Condition dans le where : si deux acceptations arrivent en même temps, une seule passe
    const { count } = await tx.order.updateMany({
      where: { id: proposal.orderId, isOpen: true, status: "searching" },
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

    const others = await tx.proposal.findMany({
      where: {
        orderId: proposal.orderId,
        status: "pending",
        id: { not: proposal.id },
      },
      include: { developer: { select: { userId: true } } },
    });
    // Les autres propositions en attente sur cette commande sont refusées.
    await tx.proposal.updateMany({
      where: {
        orderId: proposal.orderId,
        status: "pending",
        id: { not: proposal.id },
      },
      data: { status: "declined", respondedAt: new Date() },
    });
    return others;
  });
  for (const other of declinedProposals) {
    await notifyUser(other.developer.userId, {
      type: "order:status",
      orderId: proposal.orderId,
      text: `Un autre développeur a été choisi pour « ${proposal.order.title} »`,
    });
  }
  await notifyUser(proposal.developer.userId, {
    type: "order:status",
    orderId: proposal.orderId,
    text: `Votre proposition sur « ${proposal.order.title} » a été acceptée`,
  });
  notifyOrderUpdated(proposal.orderId, [
    userId,
    proposal.developer.userId,
    ...declinedProposals.map((other) => other.developer.userId),
  ]);
  notifyOpenOrdersUpdated(proposal.orderId);
  res.status(200).json({ message: "Proposal accepted" });
}

export async function directOffer(req: Request, res: Response) {
  const clientId = req.session.userId;
  if (!clientId) {
    throw new UnauthorizedError("User not authenticated");
  }

  const { devId } = await z
    .object({ devId: z.coerce.number().int().positive() })
    .parseAsync(req.params);

  const { title, description, stackId } = await z
    .object({
      title: z.string().trim().min(1).max(150),
      description: z.string().trim().min(1),
      stackId: z.number().int().positive(),
    })
    .parseAsync(req.body);

  // Le développeur, avec uniquement la stack demandée (vide s'il ne la maîtrise pas)
  const developer = await prisma.developerProfile.findUnique({
    where: { id: devId },
    include: { stacks: { where: { stackId } } },
  });

  if (!developer) {
    throw new NotFoundError("Developer not found");
  }
  if (developer.userId === clientId) {
    throw new ForbiddenError("You cannot send an offer to yourself");
  }
  if (developer.availability !== "available") {
    throw new ConflictError("Developer is not available");
  }
  if (developer.stacks.length === 0) {
    throw new ConflictError("Developer does not work with this stack");
  }

  // Création imbriquée : la commande et la proposition sont enregistrées ensemble ou pas du tout
  const order = await prisma.order.create({
    data: {
      title,
      description,
      stackId,
      clientId,
      isOpen: false, // réservée à ce développeur, absente de la liste publique
      proposals: {
        create: {
          developerId: developer.id,
          initiatedBy: "client",
          priceHour: developer.priceHour, // copie du tarif au moment de l'offre
        },
      },
    },
    include: { proposals: true },
  });

  const [proposal] = order.proposals;
  if (!proposal) {
    throw new Error("Proposal was not created with the order");
  }

  await notifyUser(developer.userId, {
    type: "order:proposal",
    orderId: order.id,
    text: `Nouvelle demande directe : « ${order.title} » (${developer.priceHour} € / h)`,
  });

  notifyOrderUpdated(order.id, [clientId, developer.userId]);
  res.status(201).json({
    orderId: order.id,
    proposalId: proposal.id,
    message: "Offer sent",
  });
}

async function findPendingOffer(proposalId: number, userId: number) {
  const proposal = await prisma.proposal.findUnique({
    where: { id: proposalId },
    include: {
      order: true,
      developer: { select: { userId: true } },
    },
  });

  if (!proposal) {
    throw new NotFoundError("Proposal not found");
  }
  // Seul le développeur propriétaire de la proposition peut répondre
  if (proposal.developer.userId !== userId) {
    throw new ForbiddenError("User cannot answer this proposal");
  }
  // Un développeur ne répond qu'aux offres envoyées par un client.
  if (proposal.initiatedBy !== "client") {
    throw new ForbiddenError("Only the client can answer this proposal");
  }
  if (proposal.status !== "pending") {
    throw new ConflictError("Proposal is no longer pending");
  }
  return proposal;
}

export async function acceptProposal(req: Request, res: Response) {
  const userId = req.session.userId;

  if (!userId) {
    throw new UnauthorizedError("User not authenticated");
  }

  const proposalIdSchema = z.object({
    id: z.coerce.number().int().positive(),
  });

  const { id } = await proposalIdSchema.parseAsync(req.params);

  const proposal = await findPendingOffer(id, userId);
  if (
    proposal.order.isOpen ||
    proposal.order.status !== "searching" ||
    proposal.order.developerId !== null
  ) {
    throw new ConflictError("Order is no longer available");
  }

  await prisma.$transaction(async (tx) => {
    // Condition dans le where : si deux acceptations arrivent en même temps, une seule passe
    const { count } = await tx.order.updateMany({
      where: {
        id: proposal.orderId,
        isOpen: false,
        status: "searching",
        developerId: null,
      },
      data: {
        developerId: proposal.developerId,
        status: "in_progress",
        isOpen: false,
        price: proposal.priceHour,
        startedAt: new Date(),
      },
    });

    if (count === 0) {
      throw new ConflictError("Order is no longer available"); // annule la transaction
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
  });
  await notifyUser(proposal.order.clientId, {
    type: "order:status",
    orderId: proposal.orderId,
    text: `Votre demande « ${proposal.order.title} » a été acceptée`,
  });
  notifyOrderUpdated(proposal.orderId, [proposal.order.clientId, userId]);
  res.status(200).json({ message: "Offer accepted" });
}

export async function declineProposal(req: Request, res: Response) {
  const userId = req.session.userId;

  if (!userId) {
    throw new UnauthorizedError("User not authenticated");
  }

  const proposalIdSchema = z.object({
    id: z.coerce.number().int().positive(),
  });

  const { id } = await proposalIdSchema.parseAsync(req.params);

  const proposal = await findPendingOffer(id, userId);

  await prisma.$transaction(async (tx) => {
    const order = await tx.order.updateMany({
      where: {
        id: proposal.orderId,
        isOpen: false,
        status: "searching",
        developerId: null,
      },
      data: { status: "cancelled", cancelReason: "no_developer" },
    });
    if (order.count === 0)
      throw new ConflictError("Order is no longer available");

    const answer = await tx.proposal.updateMany({
      where: { id: proposal.id, status: "pending" },
      data: { status: "declined", respondedAt: new Date() },
    });
    // Une erreur annule aussi la modification de la commande.
    if (answer.count === 0)
      throw new ConflictError("Proposal is no longer pending");
  });

  await notifyUser(proposal.order.clientId, {
    type: "order:status",
    orderId: proposal.orderId,
    text: `Votre demande « ${proposal.order.title} » a été refusée`,
  });

  notifyOrderUpdated(proposal.orderId, [proposal.order.clientId, userId]);
  res.status(200).json({ message: "Offer declined" });
}

// Crée la page de paiement Stripe : l'empreinte n'est enregistrée qu'à la réception du webhook
export async function createCheckout(req: Request, res: Response) {
  const userId = req.session.userId;

  if (!userId) {
    throw new UnauthorizedError("User not authenticated");
  }

  const { id } = await z
    .object({ id: z.coerce.number().int().positive() })
    .parseAsync(req.params);

  const proposal = await prisma.proposal.findUnique({
    where: { id },
    include: {
      order: { include: { payment: true } },
      developer: { select: { availability: true } },
    },
  });

  if (!proposal) {
    throw new NotFoundError("Proposal not found");
  }
  const { order } = proposal;

  // Dans les deux parcours, c'est toujours le client de la commande qui paie
  if (order.clientId !== userId) {
    throw new ForbiddenError("User is not the client of this order");
  }
  if (order.payment) {
    throw new ConflictError("Order already has a payment");
  }
  if (proposal.status !== "pending") {
    throw new ConflictError("Proposal is no longer pending");
  }
  if (order.status !== "searching") {
    throw new ConflictError("Order is no longer available");
  }
  if (proposal.developer.availability !== "available") {
    throw new ConflictError("Developer is not available");
  }

  const orderUrl = `${process.env.CLIENT_URL || "http://localhost:3000"}/orders/${order.id}`;

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    allowed_payment_method_types: ["card"],
    payment_intent_data: { capture_method: "manual" }, // empreinte, sans débit
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "eur",
          unit_amount: proposal.priceHour * 100, // en centimes, forfait d'une heure
          product_data: { name: order.title },
        },
      },
    ],
    metadata: { proposalId: String(proposal.id) }, // relu par le webhook
    success_url: `${orderUrl}?payment=success`,
    cancel_url: orderUrl,
  });

  res.status(201).json({ url: session.url });
}
