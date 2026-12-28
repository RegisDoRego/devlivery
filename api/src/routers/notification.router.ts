import { Router } from "express";
import * as notificationController from "../controllers/notification.controller.ts";
import { isAuthenticated } from "../middlewares/authenticated.middleware.ts";

export const router: Router = Router();

router.get(
  "/notifications",
  isAuthenticated,
  notificationController.getMyNotifications,
);
router.patch(
  "/notifications/read",
  isAuthenticated,
  notificationController.markAllAsRead,
);
router.patch(
  "/notifications/:id/read",
  isAuthenticated,
  notificationController.markAsRead,
);
