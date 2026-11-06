import { Router } from "express";
import * as devController from "../controllers/dev.controller.ts";

export const router: Router = Router();

router.get("/devs", devController.getAll);
router.get("/devs/avail", devController.getAllAvailable);
router.get("/devs/:id", devController.getDev);
router.patch("/developers/me/availability", devController.updateAvailability);
