import mongoose from "mongoose";

/**
 * Atomic per-service daily counter used to issue collision-free tokens
 * (e.g., H001, H002, B001) even under concurrent booking requests.
 */
const counterSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
    },
    seq: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

export const Counter = mongoose.model("Counter", counterSchema);
