/**
 * Returns today's date string in YYYY-MM-DD (UTC) so queue resets are
 * consistent regardless of host machine timezone.
 */
export function getQueueDateKey(date = new Date()) {
  const d = new Date(date);
  return d.toISOString().slice(0, 10);
}

/**
 * Formats a human-readable token number like H001, B012, SC105.
 */
export function formatTokenNumber(prefix, sequence) {
  const cleanPrefix = String(prefix || "Q").trim().toUpperCase();
  const num = Number(sequence);
  if (!Number.isInteger(num) || num < 1) {
    throw new Error("Token sequence must be a positive integer.");
  }
  return `${cleanPrefix}${String(num).padStart(3, "0")}`;
}

/**
 * Allowed staff/admin status transitions to prevent invalid queue jumps
 * (e.g., completing an already cancelled token).
 */
const ALLOWED_TRANSITIONS = {
  waiting: new Set(["serving", "skipped", "cancelled"]),
  serving: new Set(["completed", "skipped"]),
  completed: new Set([]),
  skipped: new Set(["waiting", "serving"]),
  cancelled: new Set([]),
};

export function isValidTokenTransition(fromStatus, toStatus) {
  const allowed = ALLOWED_TRANSITIONS[fromStatus];
  return Boolean(allowed && allowed.has(toStatus));
}

/**
 * Computes estimated wait time in minutes given the number of people ahead
 * (position 1 means next in line; 0 people ahead if currently serving).
 */
export function estimateWaitMinutes(peopleAhead, avgDurationMinutes = 10) {
  const count = Math.max(0, Number(peopleAhead) || 0);
  const avg = Math.max(1, Number(avgDurationMinutes) || 10);
  return Math.round(count * avg);
}

/**
 * Calculates average wait time in minutes across tokens that reached serving.
 */
export function calculateAvgWaitMinutes(tokens) {
  const durations = [];
  for (const t of tokens) {
    if (!t.createdAt || !t.servedAt) continue;
    const diffMs = new Date(t.servedAt) - new Date(t.createdAt);
    if (diffMs >= 0) {
      durations.push(diffMs / 60000);
    }
  }
  if (durations.length === 0) return 0;
  const total = durations.reduce((sum, v) => sum + v, 0);
  return Math.round(total / durations.length);
}
