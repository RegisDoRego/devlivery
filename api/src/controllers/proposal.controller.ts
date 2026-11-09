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
