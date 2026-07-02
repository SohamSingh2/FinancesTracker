import mongoose from "mongoose";

const transactionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    amount: { type: Number, required: true, min: 0 },
    category: { type: String, required: true, trim: true, index: true },
    merchant: { type: String, required: true, trim: true },
    date: { type: Date, required: true, index: true }
  },
  { timestamps: true }
);

transactionSchema.index({ userId: 1, category: 1, date: -1 });

export default mongoose.model("Transaction", transactionSchema);
