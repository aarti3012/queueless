import mongoose from "mongoose";

const serviceSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Organization",
      required: [true, "Organization is required."],
      index: true,
    },
    name: {
      type: String,
      required: [true, "Service name is required."],
      trim: true,
      minlength: [2, "Service name must be at least 2 characters."],
      maxlength: [100, "Service name must be under 100 characters."],
    },
    prefix: {
      type: String,
      trim: true,
      uppercase: true,
      maxlength: [4, "Token prefix must be 1–4 characters."],
      default: "",
      validate: {
        validator: (value) => !value || /^[A-Z0-9]+$/.test(value),
        message: "Token prefix must contain only letters or numbers.",
      },
    },
    avgDurationMinutes: {
      type: Number,
      default: 10,
      min: [1, "Average duration must be at least 1 minute."],
      max: [240, "Average duration must be under 240 minutes."],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [240, "Description must be under 240 characters."],
      default: "",
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

serviceSchema.index({ organizationId: 1, isActive: 1, name: 1 });
serviceSchema.index({ organizationId: 1, name: 1 }, { unique: true });
serviceSchema.index(
  { organizationId: 1, prefix: 1 },
  {
    unique: true,
    partialFilterExpression: { prefix: { $type: "string", $gt: "" } },
  }
);

export const Service = mongoose.model("Service", serviceSchema);
