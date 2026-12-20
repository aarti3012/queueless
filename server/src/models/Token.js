import mongoose from "mongoose";

export const TOKEN_STATUSES = [
  "waiting",
  "serving",
  "completed",
  "skipped",
  "cancelled",
];

const tokenSchema = new mongoose.Schema(
  {
    tokenNumber: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    sequence: {
      type: Number,
      required: true,
      min: 1,
    },
    queueDate: {
      type: String,
      required: true,
      match: [/^\d{4}-\d{2}-\d{2}$/, "queueDate must be YYYY-MM-DD."],
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
      index: true,
    },
    serviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Service",
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: TOKEN_STATUSES,
      default: "waiting",
      index: true,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [240, "Notes must be under 240 characters."],
      default: "",
    },
    calledAt: {
      type: Date,
      default: null,
    },
    servedAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

// Prevent duplicate token numbers or sequences for the same service on the same day
tokenSchema.index(
  { serviceId: 1, queueDate: 1, tokenNumber: 1 },
  { unique: true }
);
tokenSchema.index(
  { serviceId: 1, queueDate: 1, sequence: 1 },
  { unique: true }
);

// Fast queue ordering (next waiting token, waiting position counts)
tokenSchema.index({ serviceId: 1, queueDate: 1, status: 1, sequence: 1 });

// Fast duplicate-active token checks per customer/service/day
tokenSchema.index({ userId: 1, serviceId: 1, queueDate: 1 });

// Fast customer history lookups
tokenSchema.index({ userId: 1, createdAt: -1 });

// Fast org daily statistics
tokenSchema.index({ organizationId: 1, queueDate: 1, status: 1 });

export const Token = mongoose.model("Token", tokenSchema);
