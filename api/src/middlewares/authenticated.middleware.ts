import type { Request, Response, NextFunction } from "express";
import { UnauthorizedError } from "../lib/errors.ts";

export function isAuthenticated(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  if (!req.session.userId) {
    throw new UnauthorizedError("Not authorized");
  }
  next();
}
