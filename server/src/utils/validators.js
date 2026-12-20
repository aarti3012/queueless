import mongoose from "mongoose";
import { ORG_CATEGORIES } from "../models/Organization.js";
import { TOKEN_STATUSES } from "../models/Token.js";

export class HttpError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

export function assertValidObjectId(id, label = "ID") {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new HttpError(400, `Invalid ${label} format.`);
  }
}

export function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateRegisterPayload(payload = {}) {
  const name = typeof payload.name === "string" ? payload.name.trim() : "";
  if (name.length < 2 || name.length > 80) {
    throw new HttpError(400, "Full name must be between 2 and 80 characters.");
  }

  const email =
    typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
  if (!EMAIL_REGEX.test(email) || email.length > 120) {
    throw new HttpError(400, "Please provide a valid email address.");
  }

  const password = typeof payload.password === "string" ? payload.password : "";
  if (password.length < 6 || password.length > 72) {
    throw new HttpError(400, "Password must be between 6 and 72 characters.");
  }

  return { name, email, password };
}

export function validateLoginPayload(payload = {}) {
  const email =
    typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
  const password = typeof payload.password === "string" ? payload.password : "";

  if (!EMAIL_REGEX.test(email) || !password) {
    throw new HttpError(400, "Email and password are required.");
  }
  return { email, password };
}

export function validateOrganizationPayload(payload = {}) {
  const name = typeof payload.name === "string" ? payload.name.trim() : "";
  if (name.length < 2 || name.length > 100) {
    throw new HttpError(
      400,
      "Organization name must be between 2 and 100 characters."
    );
  }

  const category =
    typeof payload.category === "string" && payload.category.trim()
      ? payload.category.trim()
      : "Other";
  if (!ORG_CATEGORIES.includes(category)) {
    throw new HttpError(
      400,
      `Invalid category. Allowed: ${ORG_CATEGORIES.join(", ")}.`
    );
  }

  const prefix =
    typeof payload.prefix === "string" ? payload.prefix.trim().toUpperCase() : "";
  if (!/^[A-Z0-9]{1,4}$/.test(prefix)) {
    throw new HttpError(
      400,
      "Token prefix must be 1 to 4 letters or numbers (e.g., H, B, S)."
    );
  }

  const address =
    typeof payload.address === "string" ? payload.address.trim() : "";
  if (address.length > 180) {
    throw new HttpError(400, "Address must be under 180 characters.");
  }

  const description =
    typeof payload.description === "string" ? payload.description.trim() : "";
  if (description.length > 300) {
    throw new HttpError(400, "Description must be under 300 characters.");
  }

  const isActive =
    typeof payload.isActive === "boolean" ? payload.isActive : true;

  return { name, category, prefix, address, description, isActive };
}

export function validateServicePayload(payload = {}) {
  const organizationId =
    typeof payload.organizationId === "string"
      ? payload.organizationId.trim()
      : "";
  assertValidObjectId(organizationId, "organization ID");

  const name = typeof payload.name === "string" ? payload.name.trim() : "";
  if (name.length < 2 || name.length > 100) {
    throw new HttpError(400, "Service name must be between 2 and 100 characters.");
  }

  const prefix =
    typeof payload.prefix === "string" ? payload.prefix.trim().toUpperCase() : "";
  if (prefix && !/^[A-Z0-9]{1,4}$/.test(prefix)) {
    throw new HttpError(400, "Service prefix must be 1 to 4 letters or numbers.");
  }

  const avgDurationMinutes =
    payload.avgDurationMinutes !== undefined
      ? Number(payload.avgDurationMinutes)
      : 10;
  if (
    !Number.isFinite(avgDurationMinutes) ||
    avgDurationMinutes < 1 ||
    avgDurationMinutes > 240
  ) {
    throw new HttpError(
      400,
      "Average duration must be a number between 1 and 240 minutes."
    );
  }

  const description =
    typeof payload.description === "string" ? payload.description.trim() : "";
  if (description.length > 240) {
    throw new HttpError(400, "Description must be under 240 characters.");
  }

  const isActive =
    typeof payload.isActive === "boolean" ? payload.isActive : true;

  return {
    organizationId,
    name,
    prefix,
    avgDurationMinutes: Math.round(avgDurationMinutes),
    description,
    isActive,
  };
}

export function validateQueueDateParam(rawDate) {
  if (!rawDate) return null;
  const str = String(rawDate).trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    throw new HttpError(400, "Date must be in YYYY-MM-DD format.");
  }
  return str;
}

export function validateTokenStatus(status) {
  const clean = typeof status === "string" ? status.trim().toLowerCase() : "";
  if (!TOKEN_STATUSES.includes(clean)) {
    throw new HttpError(
      400,
      `Invalid token status. Allowed: ${TOKEN_STATUSES.join(", ")}.`
    );
  }
  return clean;
}
