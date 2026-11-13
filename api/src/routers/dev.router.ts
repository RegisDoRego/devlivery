import { Router } from "express";
import * as devController from "../controllers/dev.controller.ts";
import { isAuthenticated } from "../middlewares/authenticated.middleware.ts";
import { isDeveloper } from "../middlewares/is-developer.middleware.ts";

export const router: Router = Router();

router.get(
  "/developers/me",
  isAuthenticated,
  isDeveloper,
  devController.getMyProfile,
);
router.get(
  "/developers/me/orders",
  isAuthenticated,
  isDeveloper,
  devController.getMyDeveloperOrders,
);
router.get("/developers", devController.getAll);
router.get("/developers/avail", devController.getAllAvailable);
router.get("/developers/:id", devController.getDev);
router.patch(
  "/developers/me/availability",
  isAuthenticated,
  isDeveloper,
  devController.updateAvailability,
);
router.patch(
  "/developers/me",
  isAuthenticated,
  isDeveloper,
  devController.updateMyProfile,
);
router.post("/developers/me", isAuthenticated, devController.createMyProfile);
