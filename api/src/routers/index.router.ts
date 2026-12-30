import { Router } from "express";
import { router as authRouter } from "./auth.router.ts";
import { router as stackRouter } from "./stack.router.ts";
import { router as devRouter } from "./dev.router.ts";
import { router as orderRouter } from "./order.router.ts";
import { router as proposalRouter } from "./proposal.router.ts";
import { router as userRouter } from "./user.router.ts";
import { router as notificationRouter } from "./notification.router.ts";

export const router: Router = Router();

router.get("/health", (req, res) => res.json({ status: "ok" }));

router.use(authRouter);
router.use(stackRouter);
router.use(devRouter);
router.use(orderRouter);
router.use(proposalRouter);
router.use(userRouter);
router.use(notificationRouter);
