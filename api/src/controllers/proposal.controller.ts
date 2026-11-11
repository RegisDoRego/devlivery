import type { Request, Response } from "express";
import { prisma } from "../models/index.ts";
import {
  NotFoundError,
  UnauthorizedError,
  ForbiddenError,
  ConflictError,
} from "../lib/errors.ts";
import { z } from "zod";
import { notifyUser } from "../lib/notify.ts";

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
  if (proposal.status !== "pending" || proposal.expiresAt <= new Date()) {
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

  notifyUser(proposal.developer.userId, {
    type: "order:status",
    orderId: proposal.orderId,
    text: `Votre proposition sur « ${proposal.order.title} » a été refusée`,
    createdAt: new Date(),
  });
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

  await prisma.$transaction(async (tx) => {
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

    await tx.proposal.update({
      where: { id: proposal.id },
      data: { status: "accepted", respondedAt: new Date() },
    });

    // Les autres propositions en attente sur cette commande sont refusées
    await tx.proposal.updateMany({
      where: {
        orderId: proposal.orderId,
        status: "pending",
        id: { not: proposal.id },
      },
      data: { status: "declined", respondedAt: new Date() },
    });
  });
  notifyUser(proposal.developer.userId, {
    type: "order:status",
    orderId: proposal.orderId,
    text: `Votre proposition sur « ${proposal.order.title} » a été acceptée`,
    createdAt: new Date(),
  });
  res.status(200).json({ message: "Proposal accepted" });
}
const PROPOSAL_DURATION_MS = 15 * 60 * 1000; // le développeur a 15 min pour répondre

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

  const expiresAt = new Date(Date.now() + PROPOSAL_DURATION_MS);

  // Création imbriquée : la commande et la proposition sont enregistrées ensemble ou pas du tout
  const order = await prisma.order.create({
    data: {
      title,
      description,
      stackId,
      clientId,
      isOpen: false, // réservée à ce développeur, absente de la liste publique
      deadlineAt: expiresAt,
      proposals: {
        create: {
          developerId: developer.id,
          initiatedBy: "client",
          priceHour: developer.priceHour, // copie du tarif au moment de l'offre
          expiresAt,
        },
      },
    },
    include: { proposals: true },
  });

  const [proposal] = order.proposals;
  if (!proposal) {
    throw new Error("Proposal was not created with the order");
  }

  notifyUser(developer.userId, {
    type: "order:proposal",
    orderId: order.id,
    text: `Nouvelle demande directe : « ${order.title} » (${developer.priceHour} € / h)`,
    createdAt: new Date(),
  });

  res.status(201).json({
    orderId: order.id,
    proposalId: proposal.id,
    expiresAt: proposal.expiresAt,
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
  if (proposal.status !== "pending" || proposal.expiresAt <= new Date()) {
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

    await tx.proposal.update({
      where: { id: proposal.id },
      data: { status: "accepted", respondedAt: new Date() },
    });
  });
  notifyUser(proposal.order.clientId, {
    type: "order:status",
    orderId: proposal.orderId,
    text: `Votre demande « ${proposal.order.title} » a été acceptée`,
    createdAt: new Date(),
  });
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
    // Avec updateMany, on prévient les demandes simultanées éventuelles
    const { count } = await tx.proposal.updateMany({
      where: { id: proposal.id, status: "pending" },
      data: { status: "declined", respondedAt: new Date() },
    });

    if (count === 0) {
      throw new ConflictError("Proposal is no longer pending"); // annule la transaction
    }

    // La commande était réservée à ce développeur : sans lui, elle est annulée
    await tx.order.updateMany({
      where: {
        id: proposal.orderId,
        isOpen: false,
        status: "searching",
        developerId: null,
      },
      data: { status: "cancelled", cancelReason: "no_developer" },
    });
  });

  notifyUser(proposal.order.clientId, {
    type: "order:status",
    orderId: proposal.orderId,
    text: `Votre demande « ${proposal.order.title} » a été refusée`,
    createdAt: new Date(),
  });

  res.status(200).json({ message: "Offer declined" });
}
