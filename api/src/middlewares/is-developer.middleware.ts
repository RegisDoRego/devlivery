import type { Request, Response, NextFunction } from "express";
import { prisma } from "../models/index.ts";
import { UnauthorizedError } from "../lib/errors.ts";

export async function isDeveloper(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  // on récupère l'id de la session
  const userId = req.session.userId;

  // On va chercher un profil de développeur dont le userId correspond à la session
  const developerProfile = await prisma.developerProfile.findUnique({
    where: { userId },
  });
  if (!developerProfile) {
    throw new UnauthorizedError("Vous n'êtes pas autorisé");
  }
  next();
}
