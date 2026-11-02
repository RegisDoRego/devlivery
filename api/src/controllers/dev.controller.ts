import type { Request, Response } from "express";
import { prisma } from "../models/index.ts";
import {NotFoundError} from "../lib/errors.ts";

export async function getAll(req: Request, res: Response) {

  // Récupérer tous les développeurs depuis la BDD

const devs = await prisma.developerProfile.findMany({
  include: {
    user: { omit: { password: true } },
    stacks: { include: { stack: true } },
    specialities: true,
  },
});

  // On retourne tous les utilisateurs avec leur profil développeur
  res.status(200).json(devs);
}



export async function getDev(req: Request, res: Response) {

  const id = Number(req.params.id);

    const dev = await prisma.developerProfile.findUnique({
      where: {id: id}, include: {
      user: { omit: { password: true } },
      stacks: { include: { stack: true } },
      specialities: true,
    },
  });

    if (!dev) {
        throw new NotFoundError("Ce développeur n'existe pas");
    }

    // On retourne le développeur
    res.status(200).json(dev);
}