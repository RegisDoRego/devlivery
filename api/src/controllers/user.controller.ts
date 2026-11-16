import argon2 from "argon2";
import z from "zod";
import type { Request, Response } from "express";
import { prisma } from "../models/index.ts";
import {
  BadRequestError,
  ConflictError,
  UnauthorizedError,
} from "../lib/errors.ts";
import { isValidPassword } from "../lib/validators.ts";

// L'utilisateur connecté, mot de passe haché compris (isAuthenticated a déjà vérifié la session)
async function findCurrentUser(req: Request) {
  const userId = req.session.userId;
  if (!userId) throw new UnauthorizedError("Utilisateur non authentifié");

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new UnauthorizedError("Utilisateur non trouvé");
  return user;
}

// --------------------------------
// PATCH /users/me
// --------------------------------
export async function updateMe(req: Request, res: Response) {
  const bodySchema = z.object({
    firstname: z.string().trim().min(1).max(100),
    lastname: z.string().trim().min(1).max(100),
    email: z.email(),
    // Demandé seulement si l'e-mail change : c'est l'identifiant de connexion
    currentPassword: z.string().optional(),
  });
  const { firstname, lastname, email, currentPassword } =
    await bodySchema.parseAsync(req.body);

  const user = await findCurrentUser(req);

  if (email !== user.email) {
    if (
      !currentPassword ||
      !(await argon2.verify(user.password, currentPassword))
    ) {
      throw new UnauthorizedError("Mot de passe actuel incorrect");
    }
    const taken = await prisma.user.findFirst({
      where: { email, NOT: { id: user.id } },
    });
    if (taken) throw new ConflictError("This email address is already in use");
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { firstname, lastname, email },
    select: { firstname: true, lastname: true, email: true },
  });

  res.status(200).json(updated);
}

// --------------------------------
// PUT /users/me/password
// --------------------------------
export async function changePassword(req: Request, res: Response) {
  const bodySchema = z.object({
    currentPassword: z.string(),
    newPassword: z.string(),
    confirm: z.string(),
  });
  const { currentPassword, newPassword, confirm } = await bodySchema.parseAsync(
    req.body,
  );

  if (newPassword !== confirm) {
    throw new BadRequestError("Password and confirmation does not match");
  }
  // Mêmes règles qu'à l'inscription
  if (!isValidPassword(newPassword)) {
    throw new BadRequestError("Invalid password");
  }

  const user = await findCurrentUser(req);
  if (!(await argon2.verify(user.password, currentPassword))) {
    throw new UnauthorizedError("Mot de passe actuel incorrect");
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { password: await argon2.hash(newPassword) },
  });

  res.status(204).send();
}
