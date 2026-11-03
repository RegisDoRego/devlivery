import type { Request, Response } from "express";
import { prisma } from "../models/index.ts";
import { NotFoundError } from "../lib/errors.ts";

export async function getAll(req: Request, res: Response) {
  // Récupérer tous les devs depuis la BDD
  const devs = await prisma.developerProfile.findMany({
    include: {
      user: {
        omit: {
          password: true,
          email: true,
          stripeCustomerId: true,
          stripePaymentMethodId: true,
        },
      },
      stacks: { include: { stack: true } },
      specialities: true,
    },
  });

  // On retourne toutes les stacks
  res.status(200).json(devs);
}

export async function getDev(req: Request, res: Response) {
  const id = Number(req.params.id);

  const dev = await prisma.developerProfile.findUnique({
    where: { id: id },
    include: {
      user: {
        omit: {
          password: true,
          email: true,
          stripeCustomerId: true,
          stripePaymentMethodId: true,
        },
      },
      stacks: { include: { stack: true } },
      specialities: true,
    },
  });

  if (!dev) {
    throw new NotFoundError("Développeur introuvable");
  }

  // On retourne toutes les stacks
  res.status(200).json(dev);
}

export async function getAllAvailable(req: Request, res: Response) {
  const limit = Number(req.query.limit);
  const hasLimit = Number.isInteger(limit) && limit > 0;
  // Récupérer tous les devs dispo depuis la BDD
  const devs = await prisma.developerProfile.findMany({
    where: { availability: "available" },
    ...(hasLimit && { take: limit }),
    orderBy: { id: "asc" },
    include: {
      user: {
        omit: {
          password: true,
          email: true,
          stripeCustomerId: true,
          stripePaymentMethodId: true,
        },
      },
      stacks: { include: { stack: true } },
      specialities: true,
    },
  });

  // On retourne toutes les stacks
  res.status(200).json(devs);
}
