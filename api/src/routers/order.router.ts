import { Router } from "express";
import * as orderController from "../controllers/order.controller.ts";
import { isAuthenticated } from "../middlewares/authenticated.middleware.ts";
import { isDeveloper } from "../middlewares/is-developer.middleware.ts";

export const router: Router = Router();

router.post("/orders", isAuthenticated, orderController.createOrder);
router.get(
  "/orders",
  isAuthenticated,
  isDeveloper,
  orderController.getOpenOrders,
);
router.get("/orders/mine", isAuthenticated, orderController.getMyOrders);
router.get("/orders/:id", isAuthenticated, orderController.getOrderById);
router.post(
  "/orders/:id/propose",
  isAuthenticated,
  isDeveloper,
  orderController.proposeOnOrder,
);
router.get(
  "/orders/:id/proposals",
  isAuthenticated,
  orderController.getOrderProposals,
);

router.patch(
  "/orders/:id/complete",
  isAuthenticated,
  isDeveloper,
  orderController.completeOrder,
);
router.patch(
  "/orders/:id/validate",
  isAuthenticated,
  orderController.validateOrder,
);

router.patch(
  "/orders/:id/cancel",
  isAuthenticated,
  orderController.cancelOrder,
);

router.patch("/orders/:id/withdraw", 
isAuthenticated, isDeveloper, 
orderController.withdrawProposal);