import { Router } from "express";
import { router as authRouter } from "./auth.router.ts";

export const router: Router = Router();

router.get("/health", (req, res) => res.json({ status: "ok" }));

router.use(authRouter);
