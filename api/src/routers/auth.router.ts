import { Router } from "express";
import * as authController from "../controllers/auth.controller.ts";
import { isAuthenticated } from "../middlewares/authenticated.middleware.ts";

export const router: Router = Router();

router.post("/auth/register", authController.register);
router.post("/auth/login", authController.login);
router.post("/auth/logout", isAuthenticated, authController.logout);
router.get("/auth/me", isAuthenticated, authController.me);
