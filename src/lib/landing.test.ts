import { describe, it, expect } from "vitest";
import { landingPathForRole, MANAGER_LANDING_PATH, SALES_REP_LANDING_PATH } from "./landing";

// docs/issues.md #1 / docs/screen-definition.md SC00
describe("landingPathForRole", () => {
  it("上長(部下あり)は承認待ち一覧SC04へ", () => {
    expect(landingPathForRole(true)).toBe(MANAGER_LANDING_PATH);
    expect(landingPathForRole(true)).toBe("/approvals");
  });

  it("上長でない営業担当者は日報一覧SC01へ", () => {
    expect(landingPathForRole(false)).toBe(SALES_REP_LANDING_PATH);
    expect(landingPathForRole(false)).toBe("/reports");
  });
});
