import { Router } from "express";
import * as proposalController from "../controllers/proposal.controller.ts";
import { isAuthenticated } from "../middlewares/authenticated.middleware.ts";

export const router: Router = Router();

router.patch(
  "/proposals/:id/accept",
  isAuthenticated,
  proposalController.acceptOffer,
);
router.patch(
  "/proposals/:id/decline",
  isAuthenticated,
  proposalController.declineOffer,
);
