import type { Request, Response, NextFunction } from 'express';
import { prisma } from '../models/index.ts';
import { UnauthorizedError, ForbiddenError } from '../lib/errors.ts';

export async function isDeveloper(
    req: Request,
    res: Response, 
    next: NextFunction,) {

    const userId = req.session.userId;

    if (!userId) {
        throw new UnauthorizedError("User not authenticated");
    }
    const profile = await prisma.developerProfile.findUnique({
        where: { userId},
    });
    
    if (!profile) {
        throw new ForbiddenError("User is not a developer");
    }
    next();
}