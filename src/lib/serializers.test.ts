import { describe, expect, it } from "vitest";
import { toDateOnlyString } from "./serializers";

describe("toDateOnlyString", () => {
  it("UTC日付をYYYY-MM-DD形式に変換する", () => {
    expect(toDateOnlyString(new Date("2026-08-07T00:00:00.000Z"))).toBe("2026-08-07");
  });

  it("ローカルタイムゾーンの影響を受けない", () => {
    // @db.Date はUTC 0時として返るため、UTC部分だけを見て日付がずれないことを確認する
    expect(toDateOnlyString(new Date(Date.UTC(2026, 0, 1)))).toBe("2026-01-01");
  });
});
