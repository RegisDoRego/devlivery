import { Router } from "express";
import * as userController from "../controllers/user.controller.ts";
import { isAuthenticated } from "../middlewares/authenticated.middleware.ts";

export const router: Router = Router();

router.patch("/users/me", isAuthenticated, userController.updateMe);
router.put(
  "/users/me/password",
  isAuthenticated,
  userController.changePassword,
);
