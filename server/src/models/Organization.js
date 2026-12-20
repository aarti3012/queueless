import mongoose from "mongoose";

export const ORG_CATEGORIES = [
  "Hospital",
  "Bank",
  "Salon",
  "Service Center",
  "Other",
];

const organizationSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Organization name is required."],
      trim: true,
      minlength: [2, "Organization name must be at least 2 characters."],
      maxlength: [100, "Organization name must be under 100 characters."],
    },
    category: {
      type: String,
      enum: ORG_CATEGORIES,
      default: "Other",
      index: true,
    },
    prefix: {
      type: String,
      required: [true, "Token prefix is required."],
      unique: true,
      trim: true,
      uppercase: true,
      minlength: [1, "Token prefix must be 1–4 characters."],
      maxlength: [4, "Token prefix must be 1–4 characters."],
      match: [/^[A-Z0-9]+$/, "Token prefix must contain only letters or numbers."],
    },
    address: {
      type: String,
      trim: true,
      maxlength: [180, "Address must be under 180 characters."],
      default: "",
    },
    description: {
      type: String,
      trim: true,
      maxlength: [300, "Description must be under 300 characters."],
      default: "",
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  { timestamps: true }
);

organizationSchema.index({ isActive: 1, category: 1, name: 1 });

export const Organization = mongoose.model("Organization", organizationSchema);
