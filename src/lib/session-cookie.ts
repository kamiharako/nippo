// middleware.ts (Edge runtime) と lib/auth.ts (Node runtime, Prisma使用) の両方から
// 参照される定数のみを置くファイル。Prismaへの依存を持ち込まないよう分離している。
export const SESSION_COOKIE_NAME = "sid";

export const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
};
