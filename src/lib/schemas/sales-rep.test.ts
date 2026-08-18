import { describe, expect, it } from "vitest";
import { SalesRepCreateSchema } from "./sales-rep";

// docs/test-specification.md SALESREP-01
describe("SalesRepCreateSchema", () => {
  it("氏名・メール・8文字以上のパスワードがあれば成功する", () => {
    const result = SalesRepCreateSchema.safeParse({
      name: "鈴木花子",
      email: "suzuki@example.com",
      password: "password123",
    });
    expect(result.success).toBe(true);
  });

  it("パスワードが8文字未満だと失敗する", () => {
    const result = SalesRepCreateSchema.safeParse({
      name: "鈴木花子",
      email: "suzuki@example.com",
      password: "short",
    });
    expect(result.success).toBe(false);
  });

  it("メールアドレスの形式が不正だと失敗する", () => {
    const result = SalesRepCreateSchema.safeParse({
      name: "鈴木花子",
      email: "not-an-email",
      password: "password123",
    });
    expect(result.success).toBe(false);
  });

  it("manager_idは省略可能", () => {
    const result = SalesRepCreateSchema.safeParse({
      name: "鈴木花子",
      email: "suzuki@example.com",
      password: "password123",
    });
    expect(result.success).toBe(true);
  });
});
