import { ORG_CATEGORIES, Organization } from "../models/Organization.js";
import { Service } from "../models/Service.js";
import { Token } from "../models/Token.js";
import { getQueueDateKey } from "../utils/queueHelpers.js";
import {
  HttpError,
  assertValidObjectId,
  escapeRegex,
  validateOrganizationPayload,
} from "../utils/validators.js";

export async function listOrganizations(req, res) {
  const filter = {};
  const includeInactive =
    req.query.includeInactive === "true" &&
    req.user &&
    ["admin", "staff"].includes(req.user.role);

  if (!includeInactive) {
    filter.isActive = true;
  }

  if (req.query.category && req.query.category !== "All") {
    const category = String(req.query.category).trim();
    if (ORG_CATEGORIES.includes(category)) {
      filter.category = category;
    }
  }

  if (req.query.search && String(req.query.search).trim()) {
    const pattern = escapeRegex(String(req.query.search).trim().slice(0, 80));
    filter.$or = [
      { name: { $regex: pattern, $options: "i" } },
      { address: { $regex: pattern, $options: "i" } },
      { description: { $regex: pattern, $options: "i" } },
    ];
  }

  const organizations = await Organization.find(filter)
    .sort({ name: 1 })
    .lean();

  const today = getQueueDateKey();
  const [serviceCounts, waitingCounts] = await Promise.all([
    Service.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: "$organizationId", count: { $sum: 1 } } },
    ]),
    Token.aggregate([
      { $match: { queueDate: today, status: "waiting" } },
      { $group: { _id: "$organizationId", count: { $sum: 1 } } },
    ]),
  ]);

  const serviceMap = new Map(serviceCounts.map((r) => [String(r._id), r.count]));
  const waitingMap = new Map(waitingCounts.map((r) => [String(r._id), r.count]));

  res.json({
    organizations: organizations.map((org) => ({
      ...org,
      activeServicesCount: serviceMap.get(String(org._id)) || 0,
      waitingNowCount: waitingMap.get(String(org._id)) || 0,
    })),
  });
}

export async function listOrganizationServices(req, res) {
  const { id } = req.params;
  assertValidObjectId(id, "organization ID");

  const org = await Organization.findById(id).lean();
  if (!org) {
    throw new HttpError(404, "Organization not found.");
  }

  const includeInactive =
    req.query.includeInactive === "true" &&
    req.user &&
    ["admin", "staff"].includes(req.user.role);

  const filter = { organizationId: id };
  if (!includeInactive) {
    filter.isActive = true;
  }

  const services = await Service.find(filter).sort({ name: 1 }).lean();
  const today = getQueueDateKey();

  const [waitingAgg, servingTokens] = await Promise.all([
    Token.aggregate([
      {
        $match: {
          organizationId: org._id,
          queueDate: today,
          status: "waiting",
        },
      },
      { $group: { _id: "$serviceId", count: { $sum: 1 } } },
    ]),
    Token.find({
      organizationId: org._id,
      queueDate: today,
      status: "serving",
    })
      .select("serviceId tokenNumber")
      .lean(),
  ]);

  const waitingMap = new Map(waitingAgg.map((r) => [String(r._id), r.count]));
  const servingMap = new Map(
    servingTokens.map((t) => [String(t.serviceId), t.tokenNumber])
  );

  res.json({
    organization: org,
    services: services.map((s) => {
      const waitingCount = waitingMap.get(String(s._id)) || 0;
      return {
        ...s,
        effectivePrefix: s.prefix || org.prefix,
        waitingCount,
        estimatedWaitMinutes: waitingCount * (s.avgDurationMinutes || 10),
        nowServing: servingMap.get(String(s._id)) || null,
      };
    }),
  });
}

export async function createOrganization(req, res) {
  const data = validateOrganizationPayload(req.body);
  const created = await Organization.create(data);
  res.status(201).json({ organization: created });
}

export async function updateOrganization(req, res) {
  const { id } = req.params;
  assertValidObjectId(id, "organization ID");

  const data = validateOrganizationPayload(req.body);
  const updated = await Organization.findByIdAndUpdate(id, data, {
    new: true,
    runValidators: true,
  });

  if (!updated) {
    throw new HttpError(404, "Organization not found.");
  }

  res.json({ organization: updated });
}

export async function deleteOrganization(req, res) {
  const { id } = req.params;
  assertValidObjectId(id, "organization ID");

  const deleted = await Organization.findByIdAndDelete(id);
  if (!deleted) {
    throw new HttpError(404, "Organization not found.");
  }

  await Service.deleteMany({ organizationId: id });
  res.json({ message: "Organization and its services deleted successfully." });
}
