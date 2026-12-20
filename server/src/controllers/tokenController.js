import { Counter } from "../models/Counter.js";
import { Organization } from "../models/Organization.js";
import { Service } from "../models/Service.js";
import { Token } from "../models/Token.js";
import {
  estimateWaitMinutes,
  formatTokenNumber,
  getQueueDateKey,
} from "../utils/queueHelpers.js";
import { HttpError, assertValidObjectId } from "../utils/validators.js";

/**
 * Computes waiting position (1-based) and estimated wait minutes for an active
 * waiting token based on how many waiting tokens have a lower sequence today.
 */
async function enrichToken(tokenDoc) {
  let position = null;
  let peopleAhead = 0;
  let estimatedWaitMinutes = 0;
  let nowServing = null;

  const avgDuration = tokenDoc.serviceId?.avgDurationMinutes || 10;

  if (tokenDoc.status === "waiting") {
    const [aheadCount, currentServing] = await Promise.all([
      Token.countDocuments({
        serviceId: tokenDoc.serviceId?._id || tokenDoc.serviceId,
        queueDate: tokenDoc.queueDate,
        status: "waiting",
        sequence: { $lt: tokenDoc.sequence },
      }),
      Token.findOne({
        serviceId: tokenDoc.serviceId?._id || tokenDoc.serviceId,
        queueDate: tokenDoc.queueDate,
        status: "serving",
      })
        .select("tokenNumber")
        .lean(),
    ]);

    peopleAhead = aheadCount;
    position = aheadCount + 1;
    // Account for an active serving token if someone is currently at the counter
    const effectiveAhead = aheadCount + (currentServing ? 1 : 0);
    estimatedWaitMinutes = estimateWaitMinutes(effectiveAhead, avgDuration);
    nowServing = currentServing?.tokenNumber || null;
  } else if (tokenDoc.status === "serving") {
    position = 0;
    peopleAhead = 0;
    estimatedWaitMinutes = 0;
    nowServing = tokenDoc.tokenNumber;
  }

  return {
    ...tokenDoc,
    position,
    peopleAhead,
    estimatedWaitMinutes,
    nowServing,
  };
}

export async function generateToken(req, res) {
  const { organizationId, serviceId, notes } = req.body || {};
  assertValidObjectId(organizationId, "organization ID");
  assertValidObjectId(serviceId, "service ID");

  const [org, service] = await Promise.all([
    Organization.findById(organizationId).lean(),
    Service.findById(serviceId).lean(),
  ]);

  if (!org || !org.isActive) {
    throw new HttpError(404, "Selected organization is not available.");
  }
  if (!service || !service.isActive) {
    throw new HttpError(404, "Selected service is not available.");
  }
  if (String(service.organizationId) !== String(org._id)) {
    throw new HttpError(
      400,
      "Selected service does not belong to this organization."
    );
  }

  const queueDate = getQueueDateKey();

  // Prevent duplicate active waiting/serving token for the same user & service today
  const existingActive = await Token.findOne({
    userId: req.user._id,
    serviceId: service._id,
    queueDate,
    status: { $in: ["waiting", "serving"] },
  }).lean();

  if (existingActive) {
    throw new HttpError(
      409,
      `You already have an active token (${existingActive.tokenNumber}) for this service today.`
    );
  }

  const counterKey = `${org._id}:${service._id}:${queueDate}`;
  const counter = await Counter.findOneAndUpdate(
    { key: counterKey },
    { $inc: { seq: 1 } },
    { upsert: true, new: true }
  );

  const effectivePrefix = service.prefix?.trim() || org.prefix?.trim() || "Q";
  const tokenNumber = formatTokenNumber(effectivePrefix, counter.seq);
  const cleanNotes =
    typeof notes === "string" ? notes.trim().slice(0, 240) : "";

  let created;
  try {
    created = await Token.create({
      tokenNumber,
      sequence: counter.seq,
      queueDate,
      userId: req.user._id,
      organizationId: org._id,
      serviceId: service._id,
      status: "waiting",
      notes: cleanNotes,
    });
  } catch (err) {
    if (err.code === 11000) {
      throw new HttpError(
        409,
        "A conflicting token number was issued. Please try again."
      );
    }
    throw err;
  }

  const populated = await Token.findById(created._id)
    .populate("organizationId", "name category prefix address")
    .populate("serviceId", "name prefix avgDurationMinutes")
    .lean();

  res.status(201).json({ token: await enrichToken(populated) });
}

export async function getMyTokens(req, res) {
  const tokens = await Token.find({ userId: req.user._id })
    .populate("organizationId", "name category prefix address")
    .populate("serviceId", "name prefix avgDurationMinutes")
    .sort({ createdAt: -1 })
    .lean();

  const enriched = await Promise.all(tokens.map(enrichToken));
  const activeTokens = enriched.filter(
    (t) => t.status === "waiting" || t.status === "serving"
  );
  const historyTokens = enriched.filter(
    (t) => t.status !== "waiting" && t.status !== "serving"
  );

  res.json({ activeTokens, historyTokens, tokens: enriched });
}

export async function cancelMyToken(req, res) {
  const { id } = req.params;
  assertValidObjectId(id, "token ID");

  const token = await Token.findById(id);
  if (!token) {
    throw new HttpError(404, "Token not found.");
  }

  if (String(token.userId) !== String(req.user._id)) {
    throw new HttpError(403, "You can only cancel your own queue tokens.");
  }

  if (token.status !== "waiting") {
    throw new HttpError(
      400,
      `Cannot cancel a token that is already ${token.status}.`
    );
  }

  token.status = "cancelled";
  token.completedAt = new Date();
  await token.save();

  const populated = await Token.findById(token._id)
    .populate("organizationId", "name category prefix address")
    .populate("serviceId", "name prefix avgDurationMinutes")
    .lean();

  res.json({ token: await enrichToken(populated) });
}
