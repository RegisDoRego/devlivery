import type { Request, Response } from "express";
import { prisma } from "../models/index.ts";
import { z } from "zod";
import {
  NotFoundError,
  UnauthorizedError,
  ForbiddenError,
  ConflictError,
} from "../lib/errors.ts";
import {
  notifyUser,
  notifyOrderUpdated,
  notifyOpenOrdersUpdated,
} from "../lib/notify.ts";
import { canAccessOrder, READ_STATUSES } from "./message.controller.ts";
import { throws } from "node:assert";
import { releaseHold, confirmOrder } from "../lib/payment.ts";
import { getAutoConfirmAt } from "../lib/order-sweeper.ts";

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

  // Enregistrer la commande, sans limite de temps.
  const newOrder = await prisma.order.create({
    data: {
      title: title,
      description: description,
      stackId: stackId,
      clientId: clientId,
      isOpen: true,
    },
  });
  notifyOrderUpdated(newOrder.id, [clientId]);
  notifyOpenOrdersUpdated(newOrder.id);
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
  const profile = await prisma.developerProfile.findUnique({
    where: { userId },
    include: { stacks: true },
  });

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
      // Seulement les candidatures de l'utilisateur connecté.
      proposals: {
        where: {
          status: "pending",
          initiatedBy: "developer",
          developer: { userId },
        },
        select: { id: true },
      },
    },

    orderBy: {
      createdAt: "asc",
    },
  });

  res.status(200).json(
    openOrders.map(({ proposals, ...order }) => ({
      ...order,
      hasPendingProposal: proposals.length > 0,
      canPropose:
        profile !== null &&
        profile.availability === "available" &&
        profile.stacks.some((stack) => stack.stackId === order.stackId) &&
        proposals.length === 0,
    })),
  );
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
      payment: { select: { status: true } },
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
              initiatedBy: "developer",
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
  // Qui ? L'utilisateur connecté
  const userId = req.session.userId;

  if (!userId) {
    throw new UnauthorizedError("User not authenticated");
  }

  // Quoi ? L'id de la commande à valider
  const orderByIdSchema = z.object({
    id: z.coerce.number().int().positive(),
  });

  const { id } = await orderByIdSchema.parseAsync(req.params);

  // Rechercher la commande en base avec son id, la stack et le client
  const orderById = await prisma.order.findUnique({
    where: { id: id },

    include: {
      proposals: {
        where: {
          initiatedBy: "client",
          status: "pending",
          order: { payment: { status: "authorized" } }, // demande directe payée
        },
      },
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
    include: { stacks: { where: { stackId: orderById.stackId } } },
  });
  const isTargetedDeveloper =
    profile !== null &&
    orderById.proposals.some((proposal) => proposal.developerId === profile.id);

  const isClient = orderById.clientId === userId;
  const isAllowedDeveloper =
    profile !== null && orderById.developerId === profile.id;
  const canViewOrder = profile !== null && orderById.isOpen;

  if (!(
    isClient ||
    isAllowedDeveloper ||
    canViewOrder ||
    isTargetedDeveloper
  )) {
    throw new ForbiddenError("User not authorized to view this order");
  }

  // Chat : seulement le client et le développeur de la commande, une fois celle-ci démarrée (même règle que le socket)
  // canAccessOrder renvoie la commande ou null : on n'envoie qu'un booléen au navigateur
  const canChat = (await canAccessOrder(userId, id, READ_STATUSES)) !== null;
  const hasPendingProposal =
    profile !== null &&
    (await prisma.proposal.count({
      where: {
        orderId: id,
        developerId: profile.id,
        status: "pending",
        initiatedBy: "developer",
      },
    })) > 0;
  const canPropose =
    profile !== null &&
    !isClient &&
    orderById.isOpen &&
    orderById.status === "searching" &&
    profile.availability === "available" &&
    profile.stacks.length > 0 &&
    !hasPendingProposal;
  const canComplete = isAllowedDeveloper && orderById.status === "in_progress";
  const canValidate = isClient && orderById.status === "awaiting_validation";
  const canCancel = isClient && orderById.status === "searching";

  // Demande directe dont le paiement a été abandonné : le client peut le reprendre
  const unpaidProposal = canCancel
    ? await prisma.proposal.findFirst({
        where: {
          orderId: id,
          initiatedBy: "client",
          status: "pending",
          order: { payment: null },
        },
        select: { id: true, priceHour: true },
      })
    : null;

  // Compte à rebours affiché au client
  let autoConfirmAt: Date | null = null;
  if (canValidate && orderById.deliveredAt) {
    const notification = await prisma.notification.findFirst({
      where: { orderId: id, type: "order:validation" },
      select: { readAt: true },
    });
    autoConfirmAt = getAutoConfirmAt(
      orderById.deliveredAt,
      notification?.readAt ?? null,
    );
  }

  // Les propositions servent à contrôler l'accès ; la liste a sa propre route.
  const { proposals, ...order } = orderById;
  res.status(200).json({
    ...order,
    canChat,
    canPropose,
    hasPendingProposal,
    canComplete,
    canValidate,
    canCancel,
    unpaidProposal,
    autoConfirmAt,
  });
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
    include: {
      user: { select: { firstname: true, lastname: true } },
      stacks: { where: { stackId: order.stackId } },
    },
  });

  if (!profile) {
    throw new ForbiddenError("User not authorized to view this order");
  }

  if (profile.availability !== "available") {
    throw new ConflictError("You must be available to send proposals");
  }

  if (profile.stacks.length === 0) {
    throw new ConflictError("Developer does not work with this stack");
  }

  const developerName = `${profile.user.firstname} ${profile.user.lastname.charAt(0).toUpperCase()}.`;
  const proposal = await prisma.$transaction(async (tx) => {
    // Modifier la commande en premier fait attendre un éventuel autre envoi.
    // L'acceptation et l'annulation passent aussi par cette commande.
    const { count } = await tx.order.updateMany({
      where: { id: order.id, isOpen: true, status: "searching" },
      data: { status: "searching" },
    });
    if (count === 0) throw new ConflictError("Order is no longer open");

    const existing = await tx.proposal.findFirst({
      where: { orderId: order.id, developerId: profile.id, status: "pending" },
    });
    if (existing) throw new ConflictError("Proposal already pending");

    return tx.proposal.create({
      data: {
        orderId: order.id,
        developerId: profile.id,
        initiatedBy: "developer",
        priceHour: profile.priceHour,
      },
    });
  });

  await notifyUser(order.clientId, {
    type: "order:proposal",
    orderId: order.id,
    text: `${developerName} se propose sur « ${order.title} » (${Number(proposal.priceHour)} € / h)`,
  });

  notifyOrderUpdated(order.id, [order.clientId, userId]);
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
    where: { orderId: id, status: "pending", initiatedBy: "developer" },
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
    data: { status: "awaiting_validation", deliveredAt: new Date() },
  });

  if (count === 0) {
    throw new ConflictError("Order is not in progress");
  }

  await notifyUser(order.clientId, {
    type: "order:validation", // sa lecture lance le délai de 15 minutes
    orderId: order.id,
    text: `« ${order.title} » est terminée. Sans réponse de votre part dans les 15 minutes, le paiement sera validé automatiquement`,
  });

  notifyOrderUpdated(order.id, [order.clientId, userId]);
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

  // Débite l'empreinte, puis clôture la commande
  if (!(await confirmOrder(order.id))) {
    throw new ConflictError("Order is not awaiting validation");
  }

  if (order.developer) {
    await notifyUser(order.developer.userId, {
      type: "order:status",
      orderId: order.id,
      text: `« ${order.title} » a été validée par le client`,
    });
  }

  notifyOrderUpdated(order.id, [
    userId,
    ...(order.developer ? [order.developer.userId] : []),
  ]);
  res.status(200).json({ message: "Order validated" });
}

// Le client peut annuler une commande tant qu'aucun travail n'a démarré.
export async function cancelOrder(req: Request, res: Response) {
  const userId = req.session.userId;
  if (!userId) throw new UnauthorizedError("User not authenticated");

  const { id } = await z
    .object({ id: z.coerce.number().int().positive() })
    .parseAsync(req.params);
  const order = await prisma.order.findUnique({ where: { id } });
  if (!order) throw new NotFoundError("Order not found");
  if (order.clientId !== userId)
    throw new ForbiddenError("User is not the client of this order");

  const informedProposals = await prisma.$transaction(async (tx) => {
    const { count } = await tx.order.updateMany({
      where: { id, status: "searching" },
      data: {
        status: "cancelled",
        isOpen: false,
        cancelReason: "client_cancelled",
      },
    });
    if (count === 0)
      throw new ConflictError("Only a searching order can be cancelled");
    const pending = await tx.proposal.findMany({
      where: { orderId: id, status: "pending" },
      include: { developer: { select: { userId: true } } },
    });
    await tx.proposal.updateMany({
      where: { orderId: id, status: "pending" },
      data: { status: "declined", respondedAt: new Date() },
    });
    // Demande directe non payée : le développeur n'est jamais alerté
    const payment = await tx.payment.findUnique({ where: { orderId: id } });
    return order.isOpen || payment ? pending : [];
  });
  await releaseHold(id);
  for (const proposal of informedProposals) {
    await notifyUser(proposal.developer.userId, {
      type: "order:status",
      orderId: id,
      text: `« ${order.title} » a été annulée par le client`,
    });
  }
  notifyOrderUpdated(id, [
    userId,
    ...informedProposals.map((proposal) => proposal.developer.userId),
  ]);
  if (order.isOpen) notifyOpenOrdersUpdated(id);
  res.status(200).json({ message: "Order cancelled" });
}

export async function withdrawProposal(req: Request, res: Response) {
  const userId = req.session.userId;

  if (!userId) {
    throw new UnauthorizedError("User not authenticated");
  }

  const orderByIdSchema = z.object({ id: z.coerce.number().int().positive() });

  const { id } = await orderByIdSchema.parseAsync(req.params);

  const order = await prisma.order.findUnique({
    where: { id },
  });

  if (!order) {
    throw new NotFoundError("Order not found");
  }

  const profile = await prisma.developerProfile.findUnique({
    where: { userId },
  });

  if (!profile) {
    throw new ForbiddenError("User is not a developer");
  }

  const { count } = await prisma.proposal.deleteMany({
    where: {
      orderId: order.id,
      developerId: profile.id,
      status: "pending",
      initiatedBy: "developer",
    },
  });

  if (count === 0) {
    throw new ConflictError("No pending proposal to withdraw");
  }

  notifyOrderUpdated(order.id, [order.clientId, userId]);

  res.status(200).json({ message: "Proposal withdrawn" });
}
