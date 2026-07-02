import { z } from "zod";
import Transaction from "../models/Transaction.js";

const transactionSchema = z.object({
  amount: z.coerce.number().positive(),
  category: z.string().min(1),
  merchant: z.string().min(1),
  date: z.coerce.date()
});

export async function createTransaction(req, res, next) {
  try {
    const data = transactionSchema.parse(req.body);
    const transaction = await Transaction.create({ ...data, userId: req.user._id });
    res.status(201).json({ transaction });
  } catch (error) {
    error.status = error.name === "ZodError" ? 400 : error.status;
    next(error);
  }
}

export async function listTransactions(req, res, next) {
  try {
    const { category, startDate, endDate, limit = 100 } = req.query;
    const query = { userId: req.user._id };

    if (category) query.category = category;
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }

    const transactions = await Transaction.find(query)
      .sort({ date: -1 })
      .limit(Math.min(Number(limit) || 100, 500));

    res.json({ transactions });
  } catch (error) {
    next(error);
  }
}

export async function summary(req, res, next) {
  try {
    const userId = req.user._id;
    const [totals, recent] = await Promise.all([
      Transaction.aggregate([
        { $match: { userId } },
        {
          $group: {
            _id: "$category",
            total: { $sum: "$amount" },
            count: { $sum: 1 }
          }
        },
        { $sort: { total: -1 } }
      ]),
      Transaction.find({ userId }).sort({ date: -1 }).limit(8)
    ]);

    const totalSpending = totals.reduce((sum, item) => sum + item.total, 0);
    res.json({ totalSpending, categoryBreakdown: totals, recentTransactions: recent });
  } catch (error) {
    next(error);
  }
}
