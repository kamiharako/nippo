import { describe, expect, it } from "vitest";
import { CustomerWriteSchema } from "./customer";

// docs/test-specification.md CUSTOMER-02
describe("CustomerWriteSchema", () => {
  it("顧客名があれば成功する", () => {
    const result = CustomerWriteSchema.safeParse({ name: "株式会社サンプル" });
    expect(result.success).toBe(true);
  });

  it("顧客名が空だと失敗する", () => {
    const result = CustomerWriteSchema.safeParse({ name: "" });
    expect(result.success).toBe(false);
  });

  it("任意項目は省略可能", () => {
    const result = CustomerWriteSchema.safeParse({ name: "株式会社サンプル" });
    expect(result.success && Object.keys(result.data).length).toBeTruthy();
  });
});
