import { Router } from "express";
import * as authController from "../controllers/auth.controller.ts";

export const router: Router = Router();

router.post("/auth/register", authController.register);
router.post("/auth/login", authController.login);

router.get("/session-test", (req, res) => {
    res.json({ userId: req.session.userId });
});