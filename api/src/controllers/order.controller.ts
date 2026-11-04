import type { Request, Response } from "express";
import { prisma } from "../models/index.ts";
import { z } from "zod";
import { NotFoundError } from "../lib/errors.ts";

export async function createOrder(req: Request, res: Response) {
    // 1.QUI? L'utilisateur connecté
    const clientId = req.session.userId;

    if (!clientId){
        throw new NotFoundError("User not authenticated");
    } 

    // 2.QUOI? Les informations du client a valider
    const createOrderBodySchema = z.object({
        title: z.string().trim().min(1).max(150),
        description: z.string().trim().min(1),
        stackId: z.number().int().positive(),
    });

    const {title, description, stackId} = 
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