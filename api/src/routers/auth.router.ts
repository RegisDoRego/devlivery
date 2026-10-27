import { Router } from "express";
import * as authController from "../controllers/auth.controller.ts";

export const router = Router();

router.post("/auth/register", authController.register);
router.get("auth/me", authController.getMe);
