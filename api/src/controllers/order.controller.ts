import type { Request, Response } from "express";
import { prisma } from "../models/index.ts";
import { z } from "zod";
import {
  NotFoundError,
  UnauthorizedError,
  ForbiddenError,
  ConflictError,
} from "../lib/errors.ts";
import { notifyUser } from "../lib/notify.ts";
import { io } from "../socket.ts";
import { canAccessOrder, READ_STATUSES } from "./message.controller.ts";
import { text } from "node:stream/consumers";

export async function createOrder(req: Request, res: Response) {
  // 1.QUI? L'utilisateur connecté
  const clientId = req.session.userId;

  if (!clientId) {
    throw new UnauthorizedError("User not authenticated");
  }

  // 2.QUOI? Les informations du client a valider
  const createOrderBodySchema = z.object({
    title: z.string().trim().min(1).max(150),
    description: z.string().trim().min(1),
    stackId: z.number().int().positive(),
  });

  const { title, description, stackId } =
    await createOrderBodySchema.parseAsync(req.body);

  // 3. Vérifier si le stackId existe dans la BDD
  const stack = await prisma.stack.findUnique({
    where: { id: stackId },
  });

  if (!stack) {
    throw new NotFoundError("Stack not found");
  }

  // 4. calculer deadlineAt (maintenant + 2h)
  const SEARCH_DURATION_MS: number = 2 * 60 * 60 * 1000; // 2 heures in millisecondes

  const deadlineAt = new Date(Date.now() + SEARCH_DURATION_MS);

  // 5. Enregistrer la commande dans la BDD
  const newOrder = await prisma.order.create({
    data: {
      title: title,
      description: description,
      stackId: stackId,
      clientId: clientId,
      deadlineAt: deadlineAt,
      isOpen: true,
    },
  });
  res.status(201).json({ ...newOrder, message: "Order created successfully" });
}

export async function getOpenOrders(req: Request, res: Response) {
  // 1.QUI? L'utilisateur connecté
  const userId = req.session.userId;

  if (!userId) {
    throw new UnauthorizedError("User not authenticated");
  }

  // 2. QUOI? Le filtre stackId (optionnel) à valider
  const openOrdersQuerySchema = z.object({
    stackId: z.coerce.number().int().positive().optional(),
  });

  const { stackId } = await openOrdersQuerySchema.parseAsync(req.query);

  // 3. Récupérer les commandes ouvertes dans la BDD
  const openOrders = await prisma.order.findMany({
    where: {
      isOpen: true,
      status: "searching",
      clientId: { not: userId },
      // Le ternaire pose la question : y a-t-il un filtre ? Si stackId vaut 3, on fabrique l’objet { stackId: 3 } et on recopie sa propriété dans le where (... #spread). Sinon, on fabrique un objet vide, et le where ne contient aucune condition sur la stack
      ...(stackId !== undefined ? { stackId } : {}),
    },

    include: {
      stack: true,
    },

    orderBy: {
      createdAt: "asc",
    },
  });

  res.status(200).json(openOrders);
}

export async function getMyOrders(req: Request, res: Response) {
  const userId = req.session.userId;

  if (!userId) {
    throw new UnauthorizedError("User not authenticated");
  }

  const myOrders = await prisma.order.findMany({
    where: {
      clientId: userId,
    },
    include: {
      stack: true,
      developer: {
        select: {
          user: {
            select: {
              firstname: true,
              lastname: true,
            },
          },
        },
      },
      _count: {
        select: {
          proposals: {
            where: {
              status: "pending",
            },
          },
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  res.status(200).json(myOrders);
}

export async function getOrderById(req: Request, res: Response) {
  // Qui? L'utilisateur connecté
  const userId = req.session.userId;

  if (!userId) {
    throw new UnauthorizedError("User not authenticated");
  }

  // Quoi? L'id de la commande à valider
  const orderByIdSchema = z.object({
    id: z.coerce.number().int().positive(),
  });

  const { id } = await orderByIdSchema.parseAsync(req.params);

  // Rechercher la commande en base avec son id, la stack et le client
  const orderById = await prisma.order.findUnique({
    where: { id: id },

    include: {
      stack: true,
      client: { select: { firstname: true, lastname: true } },
    },
  });

  if (!orderById) {
    throw new NotFoundError("Order not found");
  }
  // Verifier l'accès client, developer authorisé ou developer sur la commande ouverte
  const profile = await prisma.developerProfile.findUnique({
    where: { userId: userId },
  });

  const isClient = orderById.clientId === userId;
  const isAllowedDeveloper =
    profile !== null && orderById.developerId === profile.id;
  const canViewOrder = profile !== null && orderById.isOpen === true;

  if (!(isClient || isAllowedDeveloper || canViewOrder)) {
    throw new ForbiddenError("User not authorized to view this order");
  }

  // Chat : seulement le client et le développeur de la commande, une fois celle-ci démarrée (même règle que le socket)
  // canAccessOrder renvoie la commande ou null : on n'envoie qu'un booléen au navigateur
  const canChat = (await canAccessOrder(userId, id, READ_STATUSES)) !== null;
  const canPropose = profile !== null && !isClient && orderById.isOpen && orderById.status === "searching"
  const canCancel = isClient && orderById.status === "searching";

  res.status(200).json({ ...orderById, canChat, canPropose, canCancel });
}

export async function proposeOnOrder(req: Request, res: Response) {
  const userId = req.session.userId;

  if (!userId) {
    throw new UnauthorizedError("User not authenticated");
  }

  const orderByIdSchema = z.object({
    id: z.coerce.number().int().positive(),
  });

  const { id } = await orderByIdSchema.parseAsync(req.params);

  // Rechercher la commande en base
  const order = await prisma.order.findUnique({
    where: {
      id: id,
    },
  });

  if (!order) {
    throw new NotFoundError("Order not found");
  }

  if (order.clientId === userId) {
    throw new ForbiddenError("User cannot propose on their own orders");
  }

  if (!order.isOpen || order.status !== "searching") {
    throw new ConflictError("Order is no longer open");
  }

  const profile = await prisma.developerProfile.findUnique({
    where: { userId },
    include: { user: { select: { firstname: true, lastname: true } } },
  });

  if (!profile) {
    throw new ForbiddenError("User not authorized to view this order");
  }

  if (profile.availability !== "available") {
    throw new ConflictError("You must be available to send proposals");
  }

  const developerName = `${profile.user.firstname} ${profile.user.lastname.charAt(0).toUpperCase()}.`;
  // Un développeur ne peut avoir qu'une proposition en attente par commande
  const existing = await prisma.proposal.findFirst({
    where: {
      orderId: order.id,
      developerId: profile.id,
      status: "pending",
      expiresAt: { gt: new Date() },
    },
  });

  if (existing) {
    throw new ConflictError("Proposal already pending");
  }

  const PROPOSAL_DURATION_MS = 15 * 60 * 1000; // le client a 15 min pour répondre

  const proposal = await prisma.proposal.create({
    data: {
      orderId: order.id,
      developerId: profile.id,
      initiatedBy: "developer",
      priceHour: profile.priceHour, // copie du tarif au moment de la proposition
      expiresAt: new Date(Date.now() + PROPOSAL_DURATION_MS),
    },
  });

  notifyUser(order.clientId, {
    type: "order:proposal",
    orderId: order.id,
    text: `${developerName} se propose sur « ${order.title} » (${Number(proposal.priceHour)} € / h)`,
    createdAt: new Date(),
  });

  io.to(`user:${order.clientId}`).emit("proposal:new", {
    id: proposal.id,
    orderId: order.id,
    developerName,
    priceHour: Number(proposal.priceHour),
    expiresAt: proposal.expiresAt,
  });

  res.status(201).json({ message: "Proposal sent" });
}

export async function getOrderProposals(req: Request, res: Response) {
  const userId = req.session.userId;

  if (!userId) {
    throw new UnauthorizedError("User not authenticated");
  }

  const orderByIdSchema = z.object({
    id: z.coerce.number().int().positive(),
  });

  const { id } = await orderByIdSchema.parseAsync(req.params);

  // Rechercher la commande en base
  const order = await prisma.order.findUnique({
    where: {
      id: id,
    },
  });

  if (!order) {
    throw new NotFoundError("Order not found");
  }

  if (order.clientId !== userId) {
    throw new ForbiddenError("User not authorized to view this order");
  }

  const proposals = await prisma.proposal.findMany({
    where: { orderId: id, status: "pending", expiresAt: { gt: new Date() } },
    include: {
      developer: {
        include: { user: { select: { firstname: true, lastname: true } } },
      },
    },
    orderBy: { createdAt: "asc" },
  });
  res.status(200).json(
    proposals.map((p) => ({
      id: p.id,
      orderId: p.orderId,
      developerName: `${p.developer.user.firstname} ${p.developer.user.lastname.charAt(0).toUpperCase()}.`,
      priceHour: Number(p.priceHour),
      expiresAt: p.expiresAt,
    })),
  );
}

export async function completeOrder(req: Request, res: Response) {
  const userId = req.session.userId;

  if (!userId) {
    throw new UnauthorizedError("User not authenticated");
  }

  const orderByIdSchema = z.object({
    id: z.coerce.number().int().positive(),
  });

  const { id } = await orderByIdSchema.parseAsync(req.params);

  const order = await prisma.order.findUnique({
    where: { id },
    include: { developer: { select: { userId: true } } },
  });

  if (!order) {
    throw new NotFoundError("Order not found");
  }

  if (order.developer?.userId !== userId) {
    throw new ForbiddenError("User is not the developer of this order");
  }

  const { count } = await prisma.order.updateMany({
    where: { id: order.id, status: "in_progress" },
    data: { status: "awaiting_validation" },
  });

  if (count === 0) {
    throw new ConflictError("Order is not in progress");
  }

  notifyUser(order.clientId, {
    type: "order:status",
    orderId: order.id,
    text: `« ${order.title} » est terminée, à vous de la valider`,
    createdAt: new Date(),
  });

  res.status(200).json({ message: "Order completed" });
}

export async function validateOrder(req: Request, res: Response) {
  const userId = req.session.userId;

  if (!userId) {
    throw new UnauthorizedError("User not authenticated");
  }

  const orderByIdSchema = z.object({
    id: z.coerce.number().int().positive(),
  });

  const { id } = await orderByIdSchema.parseAsync(req.params);

  const order = await prisma.order.findUnique({
    where: { id },
    include: { developer: { select: { userId: true } } },
  });

  if (!order) {
    throw new NotFoundError("Order not found");
  }

  if (order.clientId !== userId) {
    throw new ForbiddenError("User is not the client of this order");
  }

  const { count } = await prisma.order.updateMany({
    where: { id: order.id, status: "awaiting_validation" },
    data: { status: "closed", completedAt: new Date() },
  });

  if (count === 0) {
    throw new ConflictError("Order is not awaiting validation");
  }

  if (order.developer) {
    notifyUser(order.developer.userId, {
      type: "order:status",
      orderId: order.id,
      text: `« ${order.title} » a été validée par le client`,
      createdAt: new Date(),
    });
  }

  // TODO: Capture du paiement avec Stripe

  res.status(200).json({ message: "Order validated" });
}

export async function cancelOrder(req: Request, res: Response) {
  // L'utilisateur connecté
  const userId = req.session.userId;

  if (!userId) {
    throw new UnauthorizedError("User not authenticated");
  }

  // Quoi? L'id de la commande à annuler
  const orderByIdSchema = z.object({
    id: z.coerce.number().int().positive(),
  });

  const { id } = await orderByIdSchema.parseAsync(req.params);
  const order = await prisma.order.findUnique({
    where: { id },
  });

// on verifie que la commande existe et que c'est bien le client qui l'annule

  if (!order) {
    throw new NotFoundError("Order not found");
  }

  if (order.clientId !== userId) {
    throw new ForbiddenError("User is not the client of this order");
  }

  // Annuler seulement si aucun developpeur n'a été retenu
  await prisma.$transaction(async (tx) => {
    const { count } = await tx.order.updateMany({
      where: {id: order.id, status: "searching" },
      data: { status: "cancelled", cancelReason: "client_cancelled" },
    });

    if (count === 0) {
     throw new ConflictError("Order can not be cancelled");
  }

  await tx.proposal.updateMany({
    where: { orderId: order.id, status: "pending" },
    data: { status: "declined", respondedAt: new Date() },
  });
});

res.status(200).json({message: "Order cancelled"});
}