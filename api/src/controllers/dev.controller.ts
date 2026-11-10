import type { Request, Response } from "express";
import { prisma } from "../models/index.ts";
import {
  NotFoundError,
  UnauthorizedError,
  BadRequestError,
  ForbiddenError,
} from "../lib/errors.ts";
import z from "zod";
import { Speciality } from "../generated/prisma/enums.ts";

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
// Met à jour la disponibilité d'un développeur
export async function updateAvailability(req: Request, res: Response) {
  // On va chercher l'id dans la session
  const userId = req.session.userId;

  //Pas de session, l'utilisateur n'est pas connecté
  if (!userId) {
    throw new UnauthorizedError("Utilisateur non authentifié");
  }
  // On regarde si l'utilisateur a un profil développeur
  const profile = await prisma.developerProfile.findUnique({
    where: { userId },
  });
  // On lance une erreur s'il n'a pas de profil développeur
  if (!profile) {
    throw new ForbiddenError("Profil développeur requis");
  }

  const { availability } = req.body;

  // On accepte que les valeurs available et unavailable sinon erreur
  if (!["available", "unavailable"].includes(availability)) {
    throw new BadRequestError("Disponibilité invalide");
  }

  // On met à jour la disponibilité en BDD
  const dev = await prisma.developerProfile.update({
    where: { userId },
    data: { availability },
  });

  // On renvoie la nouvelle disponibilité
  res.status(200).json({
    availability: dev.availability,
  });
}

export async function getMyProfile(req: Request, res: Response) {
  // On va chercher l'id dans la session
  const userId = req.session.userId;

  //Pas de session, l'utilisateur n'est pas connecté
  if (!userId) {
    throw new UnauthorizedError("Utilisateur non authentifié");
  }

  // On regarde si l'utilisateur a un profil développeur
  const profile = await prisma.developerProfile.findUnique({
    where: { userId },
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
  // On lance une erreur s'il n'a pas de profil développeur
  if (!profile) {
    throw new ForbiddenError("Profil développeur requis");
  }
  res.status(200).json(profile);
}

export async function updateMyProfile(req: Request, res: Response) {
  // On va chercher l'id dans la session
  const userId = req.session.userId;

  //Pas de session, l'utilisateur n'est pas connecté
  if (!userId) {
    throw new UnauthorizedError("Utilisateur non authentifié");
  }

  const updateMyProfileBodySchema = z.object({
    priceHour: z.int().positive(),
    specialities: z
      .array(z.enum(["front", "back", "fullstack", "mobile", "devops", "data"]))
      .min(1)
      .max(2),
    stacks: z.array(z.number().int().positive()).min(1),
  });
  const { stacks, specialities, priceHour } =
    await updateMyProfileBodySchema.parseAsync(req.body);

  // On regarde si l'utilisateur a un profil développeur
  const profile = await prisma.developerProfile.findUnique({
    where: { userId },
  });

  // On lance une erreur s'il n'a pas de profil développeur
  if (!profile) {
    throw new ForbiddenError("Profil développeur requis");
  }

  const updateProfile = await prisma.developerProfile.update({
    where: { userId },
    data: {
      priceHour: priceHour,
      specialities: {
        deleteMany: {},
        create: specialities.map((speciality) => ({ speciality })),
      },
      stacks: {
        deleteMany: {},
        create: stacks.map((stackId) => ({
          stack: { connect: { id: stackId } },
        })),
      },
    },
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

  res.status(200).json(updateProfile);
}
