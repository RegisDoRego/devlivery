import { Router } from "express";
import * as proposalController from "../controllers/proposal.controller.ts";
import { isAuthenticated } from "../middlewares/authenticated.middleware.ts";
import { isDeveloper } from "../middlewares/is-developer.middleware.ts";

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

router.post(
  "/proposals/:devId",
  isAuthenticated,
  proposalController.directOffer,
);
router.patch(
  "/offers/:id/accept",
  isAuthenticated,
  isDeveloper,
  proposalController.acceptProposal,
);
router.patch(
  "/offers/:id/decline",
  isAuthenticated,
  isDeveloper,
  proposalController.declineProposal,
);

router.post(
  "/proposals/:id/checkout",
  isAuthenticated,
  proposalController.createCheckout,
);
