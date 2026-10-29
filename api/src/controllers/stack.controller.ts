import type { Request, Response } from "express";
import { prisma } from "../models/index.ts";
import {NotFoundError} from "../lib/errors.ts";

export async function getAll(req: Request, res: Response) {

  // Récupérer toutes les stacks depuis la BDD
  const stacks = await prisma.stack.findMany();

  // On retourne toutes les stacks
  res.status(200).json(stacks);
}

export async function getStack(req: Request, res: Response) {

  const id = Number(req.params.id);

    const stack = await prisma.stack.findUnique({where: {id: id}});

    if (!stack) {
        throw new NotFoundError("Cette stack n'existe pas");
    }

    // On retourne toutes les stacks
    res.status(200).json(stack);
}