import { Router } from "express";
import { createTransaction, listTransactions, summary } from "../controllers/transaction.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";

const router = Router();

router.use(requireAuth);
router.get("/", listTransactions);
router.post("/", createTransaction);
router.get("/summary", summary);

export default router;
