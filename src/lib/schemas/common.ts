import { z } from "@/lib/zod";
import { registry } from "@/lib/openapi/registry";

// docs/api-specification.md §1.4 共通レスポンス形式 / §1.3 認証関連エラーコード / §1.5 共通エラーコード
export const ErrorCode = z.enum([
  "VALIDATION_ERROR",
  "NOT_FOUND",
  "INVALID_STATUS_TRANSITION",
  "CONFLICT",
  "UNAUTHORIZED",
  "INVALID_CREDENTIALS",
  "FORBIDDEN",
  "INTERNAL_ERROR",
]);

export const ErrorResponseSchema = registry.register(
  "Error",
  z.object({
    error: z.object({
      code: ErrorCode.openapi({ example: "VALIDATION_ERROR" }),
      message: z.string(),
      details: z
        .array(z.object({ field: z.string(), message: z.string() }))
        .optional(),
    }),
  }).openapi("Error"),
);

export const PaginationSchema = z.object({
  page: z.number().int().min(1),
  per_page: z.number().int().min(1),
  total: z.number().int().min(0),
});

export function paginatedSchema<T extends z.ZodTypeAny>(item: T) {
  return z.object({
    data: z.array(item),
    pagination: PaginationSchema,
  });
}

export const PageQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  per_page: z.coerce.number().int().min(1).max(100).default(20),
});

export const IdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});
