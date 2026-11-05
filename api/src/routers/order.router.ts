import { Router } from "express";
import * as orderController from "../controllers/order.controller.ts";
import { isAuthenticated } from "../middlewares/authenticated.middleware.ts";

export const router : Router = Router();

router.post("/orders", isAuthenticated, orderController.createOrder);
// router.get("/orders", orderController.getAllOrders);