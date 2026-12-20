import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateAvgWaitMinutes,
  estimateWaitMinutes,
  formatTokenNumber,
  getQueueDateKey,
  isValidTokenTransition,
} from "../utils/queueHelpers.js";
import {
  escapeRegex,
  validateOrganizationPayload,
  validateQueueDateParam,
  validateRegisterPayload,
  validateServicePayload,
  validateTokenStatus,
} from "../utils/validators.js";

test("formatTokenNumber pads sequence numbers cleanly", () => {
  assert.equal(formatTokenNumber("H", 1), "H001");
  assert.equal(formatTokenNumber("sc", 42), "SC042");
  assert.equal(formatTokenNumber("B", 105), "B105");
  assert.throws(() => formatTokenNumber("H", 0));
});

test("getQueueDateKey returns YYYY-MM-DD in UTC", () => {
  assert.equal(getQueueDateKey(new Date("2026-12-20T05:30:00Z")), "2026-12-20");
});

test("isValidTokenTransition enforces queue state rules", () => {
  assert.equal(isValidTokenTransition("waiting", "serving"), true);
  assert.equal(isValidTokenTransition("waiting", "skipped"), true);
  assert.equal(isValidTokenTransition("waiting", "cancelled"), true);
  assert.equal(isValidTokenTransition("waiting", "completed"), false);
  assert.equal(isValidTokenTransition("serving", "completed"), true);
  assert.equal(isValidTokenTransition("serving", "skipped"), true);
  assert.equal(isValidTokenTransition("completed", "waiting"), false);
  assert.equal(isValidTokenTransition("cancelled", "serving"), false);
  assert.equal(isValidTokenTransition("skipped", "waiting"), true);
});

test("estimateWaitMinutes and calculateAvgWaitMinutes handle edge cases", () => {
  assert.equal(estimateWaitMinutes(0, 12), 0);
  assert.equal(estimateWaitMinutes(3, 10), 30);
  assert.equal(calculateAvgWaitMinutes([]), 0);
  assert.equal(
    calculateAvgWaitMinutes([
      { createdAt: "2026-12-20T10:00:00Z", servedAt: "2026-12-20T10:12:00Z" },
      { createdAt: "2026-12-20T10:00:00Z", servedAt: "2026-12-20T10:18:00Z" },
    ]),
    15
  );
});

test("validators reject bad auth, org, service, date, and status inputs", () => {
  assert.throws(
    () => validateRegisterPayload({ name: "A", email: "bad", password: "123" }),
    /Full name/
  );
  assert.throws(
    () => validateOrganizationPayload({ name: "City Hospital", prefix: "H$!" }),
    /Token prefix/
  );
  assert.throws(
    () =>
      validateServicePayload({
        organizationId: "not-an-id",
        name: "Consultation",
      }),
    /Invalid organization ID/
  );
  assert.throws(() => validateQueueDateParam("20-12-2026"), /YYYY-MM-DD/);
  assert.throws(() => validateTokenStatus("archived"), /Invalid token status/);
  assert.equal(validateTokenStatus("  Serving "), "serving");
  assert.equal(escapeRegex("Lab (24x7)+"), "Lab \\(24x7\\)\\+");
});

test("formatTokenNumber rejects non-integer sequences and uppercases prefixes", () => {
  assert.equal(formatTokenNumber("h", 42), "H042");
  assert.throws(() => formatTokenNumber("H", 0.5));
  assert.throws(() => formatTokenNumber("B", -1));
});

test("getQueueDateKey throws RangeError on invalid date input", () => {
  assert.match(getQueueDateKey(), /^\d{4}-\d{2}-\d{2}$/);
  assert.throws(() => getQueueDateKey("not-a-date"), RangeError);
});

test("estimateWaitMinutes and calculateAvgWaitMinutes handle edge inputs", () => {
  assert.equal(estimateWaitMinutes(null, 10), 0);
  assert.equal(estimateWaitMinutes(-5, 8), 0);
  assert.equal(
    calculateAvgWaitMinutes([
      { createdAt: "2026-12-20T10:00:00Z", servedAt: "2026-12-20T10:02:00Z" },
      { createdAt: "2026-12-20T10:00:00Z", servedAt: null },
    ]),
    2
  );
});
