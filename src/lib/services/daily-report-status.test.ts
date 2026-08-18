import { describe, expect, it } from "vitest";
import type { DailyReportStatus } from "@prisma/client";
import { assertCanPerformAction, canPerformAction, type DailyReportAction } from "./daily-report-status";
import { ApiError } from "@/lib/api/errors";

// docs/test-specification.md §3 日報ステータス遷移テストマトリクス
const MATRIX: Array<{ status: DailyReportStatus; action: DailyReportAction; allowed: boolean }> = [
  { status: "draft", action: "edit", allowed: true },
  { status: "draft", action: "submit", allowed: true },
  { status: "draft", action: "delete", allowed: true },
  { status: "draft", action: "approve", allowed: false },
  { status: "draft", action: "reject", allowed: false },
  { status: "submitted", action: "edit", allowed: false },
  { status: "submitted", action: "submit", allowed: false },
  { status: "submitted", action: "delete", allowed: false },
  { status: "submitted", action: "approve", allowed: true },
  { status: "submitted", action: "reject", allowed: true },
  { status: "approved", action: "edit", allowed: false },
  { status: "approved", action: "submit", allowed: false },
  { status: "approved", action: "delete", allowed: false },
  { status: "approved", action: "approve", allowed: false },
  { status: "approved", action: "reject", allowed: false },
];

describe("canPerformAction", () => {
  it.each(MATRIX)("status=$status action=$action -> allowed=$allowed", ({ status, action, allowed }) => {
    expect(canPerformAction(status, action)).toBe(allowed);
  });
});

describe("assertCanPerformAction", () => {
  it("許可された遷移では例外を投げない", () => {
    expect(() => assertCanPerformAction("draft", "submit")).not.toThrow();
  });

  it("許可されない遷移は409 INVALID_STATUS_TRANSITIONを投げる", () => {
    expect(() => assertCanPerformAction("draft", "approve")).toThrow(ApiError);
    try {
      assertCanPerformAction("approved", "reject");
      expect.unreachable();
    } catch (err) {
      expect(err).toBeInstanceOf(ApiError);
      expect((err as ApiError).status).toBe(409);
      expect((err as ApiError).code).toBe("INVALID_STATUS_TRANSITION");
    }
  });
});
