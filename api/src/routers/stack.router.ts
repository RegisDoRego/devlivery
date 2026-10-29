import { Router } from "express";
import * as stackController from "../controllers/stack.controller.ts";

export const router: Router = Router();

router.get("/stacks", stackController.getAll);
router.get("/stacks/:id", stackController.getStack);


