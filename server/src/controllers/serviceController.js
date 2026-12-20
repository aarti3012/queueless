import { Organization } from "../models/Organization.js";
import { Service } from "../models/Service.js";
import {
  HttpError,
  assertValidObjectId,
  validateServicePayload,
} from "../utils/validators.js";

export async function createService(req, res) {
  const data = validateServicePayload(req.body);
  const org = await Organization.findById(data.organizationId).lean();
  if (!org) {
    throw new HttpError(404, "Organization not found.");
  }

  const created = await Service.create(data);
  res.status(201).json({ service: created });
}

export async function updateService(req, res) {
  const { id } = req.params;
  assertValidObjectId(id, "service ID");

  const data = validateServicePayload(req.body);
  const org = await Organization.findById(data.organizationId).lean();
  if (!org) {
    throw new HttpError(404, "Organization not found.");
  }

  const updated = await Service.findByIdAndUpdate(id, data, {
    new: true,
    runValidators: true,
  });
  if (!updated) {
    throw new HttpError(404, "Service not found.");
  }

  res.json({ service: updated });
}

export async function deleteService(req, res) {
  const { id } = req.params;
  assertValidObjectId(id, "service ID");

  const deleted = await Service.findByIdAndDelete(id);
  if (!deleted) {
    throw new HttpError(404, "Service not found.");
  }

  res.json({ message: "Service deleted successfully." });
}
