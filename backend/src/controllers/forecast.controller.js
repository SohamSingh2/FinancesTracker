import { z } from "zod";
import Transaction from "../models/Transaction.js";

const forecastSchema = z.object({
  category: z.string().min(1)
});

function summarizeTransactions(transactions) {
  return transactions
    .slice(-12)
    .map((tx) => `${tx.date.toISOString().slice(0, 10)}: $${tx.amount.toFixed(2)} at ${tx.merchant}`)
    .join("\n");
}

function buildPrompt({ category, transactions, prediction }) {
  return `You are a financial assistant helping a user understand their spending behavior.

The user selected the category: ${category}

Here is their recent spending data:
${summarizeTransactions(transactions)}

Here is the predicted spending for the next period:
$${prediction.predicted_spending.toFixed(2)}

Here is the historical average:
$${prediction.average_spending.toFixed(2)}

Your task:
* Analyze the trend in spending
* Compare predicted spending to past average
* Identify unusual patterns
* Give 2-3 specific, actionable insights

Rules:
* Use real numbers from the data
* Be concise
* Avoid generic advice
* Focus on patterns and behavior

Output:
* Bullet points
* Each insight 1-2 sentences`;
}

async function callOllama(prompt) {
  const ollamaUrl = process.env.OLLAMA_URL || "http://localhost:11434";
  const response = await fetch(`${ollamaUrl}/api/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: process.env.OLLAMA_MODEL || "llama3",
      prompt,
      stream: false
    })
  });

  if (!response.ok) {
    throw new Error(`Ollama failed with status ${response.status}`);
  }

  const data = await response.json();
  return data.response?.trim() || "No AI insight was generated.";
}

export async function forecast(req, res, next) {
  try {
    const { category } = forecastSchema.parse(req.body);
    const transactions = await Transaction.find({ userId: req.user._id, category })
      .sort({ date: 1 })
      .limit(365);

    if (transactions.length < 2) {
      return res.status(400).json({ message: "At least two transactions are needed to forecast this category." });
    }

    const mlUrl = process.env.ML_SERVICE_URL || "http://localhost:8000";
    const mlResponse = await fetch(`${mlUrl}/forecast`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        transactions: transactions.map((tx) => ({
          amount: tx.amount,
          date: tx.date.toISOString()
        }))
      })
    });

    if (!mlResponse.ok) {
      throw new Error(`ML service failed with status ${mlResponse.status}`);
    }

    const prediction = await mlResponse.json();
    const percentChange =
      prediction.average_spending === 0
        ? 0
        : ((prediction.predicted_spending - prediction.average_spending) / prediction.average_spending) * 100;

    let insights;
    try {
      insights = await callOllama(buildPrompt({ category, transactions, prediction }));
    } catch (error) {
      insights = `- AI insights unavailable: ${error.message}\n- Predicted spending is $${prediction.predicted_spending.toFixed(2)} versus an average of $${prediction.average_spending.toFixed(2)}.`;
    }

    res.json({
      category,
      predictedSpending: prediction.predicted_spending,
      averageSpending: prediction.average_spending,
      trend: prediction.trend,
      percentChange,
      transactionCount: transactions.length,
      insights
    });
  } catch (error) {
    error.status = error.name === "ZodError" ? 400 : error.status;
    next(error);
  }
}
