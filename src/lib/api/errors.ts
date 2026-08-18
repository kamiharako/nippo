import { NextResponse } from "next/server";
import { ZodError } from "zod";

export type ApiErrorCode =
  | "VALIDATION_ERROR"
  | "NOT_FOUND"
  | "INVALID_STATUS_TRANSITION"
  | "CONFLICT"
  | "UNAUTHORIZED"
  | "INVALID_CREDENTIALS"
  | "FORBIDDEN"
  | "INTERNAL_ERROR";

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: ApiErrorCode,
    message: string,
    public details?: { field: string; message: string }[],
  ) {
    super(message);
  }
}

// docs/api-specification.md §1.3 / §1.5 共通・認証エラーコード
export const notFound = (message = "指定IDのリソースが存在しません") =>
  new ApiError(404, "NOT_FOUND", message);

export const unauthorized = (message = "ログインが必要です") =>
  new ApiError(401, "UNAUTHORIZED", message);

export const invalidCredentials = (message = "メールアドレスまたはパスワードが一致しません") =>
  new ApiError(401, "INVALID_CREDENTIALS", message);

export const forbidden = (message = "この操作を行う権限がありません") =>
  new ApiError(403, "FORBIDDEN", message);

export const invalidStatusTransition = (message = "現在のステータスではこの操作を行えません") =>
  new ApiError(409, "INVALID_STATUS_TRANSITION", message);

export const conflict = (message = "他のデータから参照されているため操作できません") =>
  new ApiError(409, "CONFLICT", message);

export const validationError = (zodError: ZodError) =>
  new ApiError(
    400,
    "VALIDATION_ERROR",
    "入力内容を確認してください",
    zodError.issues.map((issue) => ({ field: issue.path.join(".") || "(root)", message: issue.message })),
  );

export function jsonError(err: ApiError) {
  return NextResponse.json(
    {
      error: {
        code: err.code,
        message: err.message,
        ...(err.details ? { details: err.details } : {}),
      },
    },
    { status: err.status },
  );
}

type RouteHandler = (...args: never[]) => Promise<Response>;

export function withErrorHandling<H extends RouteHandler>(handler: H): H {
  return (async (...args: Parameters<H>) => {
    try {
      return await handler(...args);
    } catch (err) {
      if (err instanceof ApiError) return jsonError(err);
      if (err instanceof ZodError) return jsonError(validationError(err));
      console.error(err);
      return jsonError(new ApiError(500, "INTERNAL_ERROR", "サーバー内部エラーが発生しました"));
    }
  }) as H;
}
