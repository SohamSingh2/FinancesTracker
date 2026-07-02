import { Router } from "express";
import { forecast } from "../controllers/forecast.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";

const router = Router();

router.post("/", requireAuth, forecast);

export default router;
