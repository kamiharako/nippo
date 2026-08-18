import { describe, expect, it } from "vitest";
import { ApproveRequestSchema, DailyReportWriteSchema, VisitInputSchema } from "./daily-report";

// docs/test-specification.md REPORT-02
describe("DailyReportWriteSchema", () => {
  it("report_dateがYYYY-MM-DD形式なら成功する", () => {
    const result = DailyReportWriteSchema.safeParse({ report_date: "2026-08-07" });
    expect(result.success).toBe(true);
  });

  it("report_dateが未指定だと失敗する", () => {
    const result = DailyReportWriteSchema.safeParse({});
    expect(result.success).toBe(false);
  });

  it("report_dateの形式が不正だと失敗する", () => {
    const result = DailyReportWriteSchema.safeParse({ report_date: "2026/08/07" });
    expect(result.success).toBe(false);
  });

  it("visitsを省略しても成功する(下書きは0件許容)", () => {
    const result = DailyReportWriteSchema.safeParse({ report_date: "2026-08-07" });
    expect(result.success).toBe(true);
  });
});

// docs/test-specification.md VISIT-03/VISIT-04
describe("VisitInputSchema", () => {
  it("customer_idとvisit_contentが揃っていれば成功する", () => {
    const result = VisitInputSchema.safeParse({ customer_id: 1, visit_content: "訪問内容" });
    expect(result.success).toBe(true);
  });

  it("customer_idが未指定だと失敗する", () => {
    const result = VisitInputSchema.safeParse({ visit_content: "訪問内容" });
    expect(result.success).toBe(false);
  });

  it("visit_contentが空文字だと失敗する", () => {
    const result = VisitInputSchema.safeParse({ customer_id: 1, visit_content: "" });
    expect(result.success).toBe(false);
  });
});

// docs/test-specification.md APPROVAL-04
describe("ApproveRequestSchema", () => {
  it("manager_commentが空だと失敗する(承認時はコメント必須)", () => {
    const result = ApproveRequestSchema.safeParse({ manager_comment: "" });
    expect(result.success).toBe(false);
  });

  it("manager_commentがあれば成功する", () => {
    const result = ApproveRequestSchema.safeParse({ manager_comment: "確認しました" });
    expect(result.success).toBe(true);
  });
});
