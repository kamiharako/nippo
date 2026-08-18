import { describe, expect, it } from "vitest";
import { LoginRequestSchema } from "./auth";

// docs/test-specification.md AUTH-04/AUTH-05
describe("LoginRequestSchema", () => {
  it("正しいメールアドレス・パスワードを受け付ける", () => {
    const result = LoginRequestSchema.safeParse({ email: "suzuki@example.com", password: "password123" });
    expect(result.success).toBe(true);
  });

  it("メールアドレスが空だと失敗する", () => {
    const result = LoginRequestSchema.safeParse({ email: "", password: "password123" });
    expect(result.success).toBe(false);
  });

  it("メールアドレスの形式が不正だと失敗する", () => {
    const result = LoginRequestSchema.safeParse({ email: "not-an-email", password: "password123" });
    expect(result.success).toBe(false);
  });

  it("パスワードが空だと失敗する", () => {
    const result = LoginRequestSchema.safeParse({ email: "suzuki@example.com", password: "" });
    expect(result.success).toBe(false);
  });
});
