import mongoose from "mongoose";
import { TOKEN_STATUSES, Token } from "../models/Token.js";
import { Service } from "../models/Service.js";
import {
  calculateAvgWaitMinutes,
  getQueueDateKey,
  isValidTokenTransition,
} from "../utils/queueHelpers.js";
import {
  HttpError,
  assertValidObjectId,
  validateQueueDateParam,
  validateTokenStatus,
} from "../utils/validators.js";

function assertStaffOrgAccess(user, organizationId) {
  // Admin can manage all organizations; staff scoped if organizationId is assigned
  if (user.role === "admin") return;
  if (
    user.organizationId &&
    String(user.organizationId) !== String(organizationId)
  ) {
    throw new HttpError(
      403,
      "You are only authorized to manage queues for your assigned organization."
    );
  }
}

export async function getQueue(req, res) {
  const queueDate = validateQueueDateParam(req.query.date) || getQueueDateKey();
  const filter = { queueDate };

  if (req.query.organizationId) {
    assertValidObjectId(req.query.organizationId, "organization ID");
    assertStaffOrgAccess(req.user, req.query.organizationId);
    filter.organizationId = req.query.organizationId;
  } else if (req.user.role === "staff" && req.user.organizationId) {
    filter.organizationId = req.user.organizationId;
  }

  if (req.query.serviceId && req.query.serviceId !== "All") {
    assertValidObjectId(req.query.serviceId, "service ID");
    filter.serviceId = req.query.serviceId;
  }

  const tokens = await Token.find(filter)
    .populate("userId", "name email")
    .populate("organizationId", "name category prefix")
    .populate("serviceId", "name prefix avgDurationMinutes")
    .sort({ sequence: 1, createdAt: 1 })
    .lean();

  res.json({
    queueDate,
    waiting: tokens.filter((t) => t.status === "waiting"),
    serving: tokens.filter((t) => t.status === "serving"),
    completed: tokens.filter((t) => t.status === "completed"),
    skipped: tokens.filter((t) => t.status === "skipped"),
    cancelled: tokens.filter((t) => t.status === "cancelled"),
    tokens,
  });
}

export async function callNextToken(req, res) {
  const { organizationId, serviceId } = req.body || {};
  assertValidObjectId(organizationId, "organization ID");
  assertValidObjectId(serviceId, "service ID");
  assertStaffOrgAccess(req.user, organizationId);

  const service = await Service.findById(serviceId).lean();
  if (
    !service ||
    !service.isActive ||
    String(service.organizationId) !== String(organizationId)
  ) {
    throw new HttpError(404, "Active service not found for this organization.");
  }

  const queueDate = getQueueDateKey();
  const now = new Date();

  // Atomically pick the earliest waiting token and mark it serving
  const nextToken = await Token.findOneAndUpdate(
    {
      organizationId,
      serviceId,
      queueDate,
      status: "waiting",
    },
    {
      $set: {
        status: "serving",
        calledAt: now,
        servedAt: now,
      },
    },
    {
      sort: { sequence: 1 },
      new: true,
    }
  )
    .populate("userId", "name email")
    .populate("organizationId", "name category prefix")
    .populate("serviceId", "name prefix avgDurationMinutes")
    .lean();

  if (!nextToken) {
    throw new HttpError(404, "No waiting customers in this queue right now.");
  }

  res.json({ token: nextToken });
}

export async function updateTokenStatus(req, res) {
  const { id } = req.params;
  assertValidObjectId(id, "token ID");

  const nextStatus = validateTokenStatus(req.body?.status);
  const token = await Token.findById(id);
  if (!token) {
    throw new HttpError(404, "Token not found.");
  }

  assertStaffOrgAccess(req.user, token.organizationId);

  if (token.status === nextStatus) {
    const populatedSame = await Token.findById(token._id)
      .populate("userId", "name email")
      .populate("organizationId", "name category prefix")
      .populate("serviceId", "name prefix avgDurationMinutes")
      .lean();
    return res.json({ token: populatedSame });
  }

  if (!isValidTokenTransition(token.status, nextStatus)) {
    throw new HttpError(
      400,
      `Invalid transition from "${token.status}" to "${nextStatus}".`
    );
  }

  const now = new Date();
  const updateFields = { status: nextStatus };

  if (nextStatus === "serving") {
    updateFields.calledAt = token.calledAt || now;
    updateFields.servedAt = now;
  } else if (
    nextStatus === "completed" ||
    nextStatus === "skipped" ||
    nextStatus === "cancelled"
  ) {
    updateFields.completedAt = now;
  } else if (nextStatus === "waiting") {
    updateFields.completedAt = null;
  }

  // Optimistic status guard prevents lost updates when two staff act concurrently
  const updated = await Token.findOneAndUpdate(
    { _id: id, status: token.status },
    { $set: updateFields },
    { new: true }
  )
    .populate("userId", "name email")
    .populate("organizationId", "name category prefix")
    .populate("serviceId", "name prefix avgDurationMinutes")
    .lean();

  if (!updated) {
    throw new HttpError(
      409,
      "Token status was updated by another staff member. Please refresh."
    );
  }

  res.json({ token: updated });
}

export async function getDailyStats(req, res) {
  const queueDate = validateQueueDateParam(req.query.date) || getQueueDateKey();
  const match = { queueDate };

  if (req.query.organizationId && req.query.organizationId !== "All") {
    assertValidObjectId(req.query.organizationId, "organization ID");
    assertStaffOrgAccess(req.user, req.query.organizationId);
    match.organizationId = new mongoose.Types.ObjectId(req.query.organizationId);
  } else if (req.user.role === "staff" && req.user.organizationId) {
    match.organizationId = new mongoose.Types.ObjectId(req.user.organizationId);
  }

  const [statusAgg, serviceAgg, servedSamples] = await Promise.all([
    Token.aggregate([
      { $match: match },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
    Token.aggregate([
      { $match: match },
      {
        $group: {
          _id: { serviceId: "$serviceId", status: "$status" },
          count: { $sum: 1 },
        },
      },
      {
        $lookup: {
          from: "services",
          localField: "_id.serviceId",
          foreignField: "_id",
          as: "service",
        },
      },
      { $unwind: { path: "$service", preserveNullAndEmptyArrays: true } },
    ]),
    Token.find({ ...match, servedAt: { $ne: null } })
      .select("createdAt servedAt")
      .lean(),
  ]);

  const byStatus = Object.fromEntries(TOKEN_STATUSES.map((s) => [s, 0]));
  let total = 0;
  for (const row of statusAgg) {
    if (row._id in byStatus) {
      byStatus[row._id] = row.count;
      total += row.count;
    }
  }

  const serviceBreakdownMap = new Map();
  for (const row of serviceAgg) {
    const key = String(row._id.serviceId);
    if (!serviceBreakdownMap.has(key)) {
      serviceBreakdownMap.set(key, {
        serviceId: key,
        serviceName: row.service?.name || "Unknown Service",
        total: 0,
        waiting: 0,
        serving: 0,
        completed: 0,
        skipped: 0,
        cancelled: 0,
      });
    }
    const entry = serviceBreakdownMap.get(key);
    entry[row._id.status] = row.count;
    entry.total += row.count;
  }

  const completionRate =
    total > 0 ? Math.round((byStatus.completed / total) * 100) : 0;

  res.json({
    stats: {
      queueDate,
      total,
      byStatus,
      waiting: byStatus.waiting,
      serving: byStatus.serving,
      completed: byStatus.completed,
      skipped: byStatus.skipped,
      cancelled: byStatus.cancelled,
      completionRate,
      avgWaitMinutes: calculateAvgWaitMinutes(servedSamples),
      byService: Array.from(serviceBreakdownMap.values()).sort(
        (a, b) => b.total - a.total
      ),
    },
  });
}
