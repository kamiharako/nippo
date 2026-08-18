import { registry } from "@/lib/openapi/registry";
import { z } from "@/lib/zod";
import { ErrorResponseSchema, IdParamSchema, paginatedSchema } from "@/lib/schemas/common";
import { LoginRequestSchema, AuthUserSchema } from "@/lib/schemas/auth";
import {
  SalesRepSchema,
  SalesRepCreateSchema,
  SalesRepUpdateSchema,
  SalesRepListQuerySchema,
} from "@/lib/schemas/sales-rep";
import {
  CustomerSchema,
  CustomerWriteSchema,
  CustomerListQuerySchema,
} from "@/lib/schemas/customer";
import {
  DailyReportListItemSchema,
  DailyReportDetailSchema,
  DailyReportWriteSchema,
  DailyReportListQuerySchema,
  ApproveRequestSchema,
  RejectRequestSchema,
} from "@/lib/schemas/daily-report";

const cookieAuth = registry.registerComponent("securitySchemes", "cookieAuth", {
  type: "apiKey",
  in: "cookie",
  name: "sid",
});

const jsonBody = <T extends z.ZodTypeAny>(schema: T) => ({
  content: { "application/json": { schema } },
});

const errors = {
  400: { description: "VALIDATION_ERROR", content: { "application/json": { schema: ErrorResponseSchema } } },
  401: { description: "UNAUTHORIZED", content: { "application/json": { schema: ErrorResponseSchema } } },
  403: { description: "FORBIDDEN", content: { "application/json": { schema: ErrorResponseSchema } } },
  404: { description: "NOT_FOUND", content: { "application/json": { schema: ErrorResponseSchema } } },
  409: { description: "CONFLICT / INVALID_STATUS_TRANSITION", content: { "application/json": { schema: ErrorResponseSchema } } },
};

// ---- 2. 認証API ----
registry.registerPath({
  method: "post",
  path: "/api/auth/login",
  tags: ["auth"],
  request: { body: jsonBody(LoginRequestSchema) },
  responses: {
    200: { description: "ログイン成功", content: { "application/json": { schema: AuthUserSchema } } },
    401: errors[401],
  },
});

registry.registerPath({
  method: "post",
  path: "/api/auth/logout",
  tags: ["auth"],
  security: [{ [cookieAuth.name]: [] }],
  responses: { 204: { description: "ログアウト成功" } },
});

registry.registerPath({
  method: "get",
  path: "/api/auth/me",
  tags: ["auth"],
  security: [{ [cookieAuth.name]: [] }],
  responses: {
    200: { description: "ログイン中ユーザー情報", content: { "application/json": { schema: AuthUserSchema } } },
    401: errors[401],
  },
});

// ---- 3. 営業マスタAPI ----
registry.registerPath({
  method: "get",
  path: "/api/sales-reps",
  tags: ["sales-reps"],
  security: [{ [cookieAuth.name]: [] }],
  request: { query: SalesRepListQuerySchema },
  responses: {
    200: { description: "一覧", content: { "application/json": { schema: paginatedSchema(SalesRepSchema) } } },
    401: errors[401],
  },
});

registry.registerPath({
  method: "get",
  path: "/api/sales-reps/{id}",
  tags: ["sales-reps"],
  security: [{ [cookieAuth.name]: [] }],
  request: { params: IdParamSchema },
  responses: {
    200: { description: "詳細", content: { "application/json": { schema: SalesRepSchema } } },
    401: errors[401],
    404: errors[404],
  },
});

registry.registerPath({
  method: "post",
  path: "/api/sales-reps",
  tags: ["sales-reps"],
  security: [{ [cookieAuth.name]: [] }],
  request: { body: jsonBody(SalesRepCreateSchema) },
  responses: {
    201: { description: "作成成功", content: { "application/json": { schema: SalesRepSchema } } },
    400: errors[400],
    401: errors[401],
    409: errors[409],
  },
});

registry.registerPath({
  method: "put",
  path: "/api/sales-reps/{id}",
  tags: ["sales-reps"],
  security: [{ [cookieAuth.name]: [] }],
  request: { params: IdParamSchema, body: jsonBody(SalesRepUpdateSchema) },
  responses: {
    200: { description: "更新成功", content: { "application/json": { schema: SalesRepSchema } } },
    400: errors[400],
    401: errors[401],
    404: errors[404],
  },
});

registry.registerPath({
  method: "delete",
  path: "/api/sales-reps/{id}",
  tags: ["sales-reps"],
  security: [{ [cookieAuth.name]: [] }],
  request: { params: IdParamSchema },
  responses: {
    204: { description: "削除成功" },
    401: errors[401],
    409: errors[409],
  },
});

// ---- 4. 顧客マスタAPI ----
registry.registerPath({
  method: "get",
  path: "/api/customers",
  tags: ["customers"],
  security: [{ [cookieAuth.name]: [] }],
  request: { query: CustomerListQuerySchema },
  responses: {
    200: { description: "一覧", content: { "application/json": { schema: paginatedSchema(CustomerSchema) } } },
    401: errors[401],
  },
});

registry.registerPath({
  method: "get",
  path: "/api/customers/{id}",
  tags: ["customers"],
  security: [{ [cookieAuth.name]: [] }],
  request: { params: IdParamSchema },
  responses: {
    200: { description: "詳細", content: { "application/json": { schema: CustomerSchema } } },
    401: errors[401],
    404: errors[404],
  },
});

registry.registerPath({
  method: "post",
  path: "/api/customers",
  tags: ["customers"],
  security: [{ [cookieAuth.name]: [] }],
  request: { body: jsonBody(CustomerWriteSchema) },
  responses: {
    201: { description: "作成成功", content: { "application/json": { schema: CustomerSchema } } },
    400: errors[400],
    401: errors[401],
  },
});

registry.registerPath({
  method: "put",
  path: "/api/customers/{id}",
  tags: ["customers"],
  security: [{ [cookieAuth.name]: [] }],
  request: { params: IdParamSchema, body: jsonBody(CustomerWriteSchema) },
  responses: {
    200: { description: "更新成功", content: { "application/json": { schema: CustomerSchema } } },
    400: errors[400],
    401: errors[401],
    404: errors[404],
  },
});

registry.registerPath({
  method: "delete",
  path: "/api/customers/{id}",
  tags: ["customers"],
  security: [{ [cookieAuth.name]: [] }],
  request: { params: IdParamSchema },
  responses: {
    204: { description: "削除成功" },
    401: errors[401],
    409: errors[409],
  },
});

// ---- 5. 日報API ----
registry.registerPath({
  method: "get",
  path: "/api/daily-reports",
  tags: ["daily-reports"],
  security: [{ [cookieAuth.name]: [] }],
  request: { query: DailyReportListQuerySchema },
  responses: {
    200: { description: "一覧", content: { "application/json": { schema: paginatedSchema(DailyReportListItemSchema) } } },
    401: errors[401],
    403: errors[403],
  },
});

registry.registerPath({
  method: "get",
  path: "/api/daily-reports/{id}",
  tags: ["daily-reports"],
  security: [{ [cookieAuth.name]: [] }],
  request: { params: IdParamSchema },
  responses: {
    200: { description: "詳細", content: { "application/json": { schema: DailyReportDetailSchema } } },
    401: errors[401],
    404: errors[404],
  },
});

registry.registerPath({
  method: "post",
  path: "/api/daily-reports",
  tags: ["daily-reports"],
  security: [{ [cookieAuth.name]: [] }],
  request: { body: jsonBody(DailyReportWriteSchema) },
  responses: {
    201: { description: "作成成功(draft)", content: { "application/json": { schema: DailyReportDetailSchema } } },
    400: errors[400],
    401: errors[401],
  },
});

registry.registerPath({
  method: "put",
  path: "/api/daily-reports/{id}",
  tags: ["daily-reports"],
  security: [{ [cookieAuth.name]: [] }],
  request: { params: IdParamSchema, body: jsonBody(DailyReportWriteSchema) },
  responses: {
    200: { description: "更新成功", content: { "application/json": { schema: DailyReportDetailSchema } } },
    400: errors[400],
    401: errors[401],
    403: errors[403],
    404: errors[404],
    409: errors[409],
  },
});

registry.registerPath({
  method: "delete",
  path: "/api/daily-reports/{id}",
  tags: ["daily-reports"],
  security: [{ [cookieAuth.name]: [] }],
  request: { params: IdParamSchema },
  responses: {
    204: { description: "削除成功" },
    401: errors[401],
    403: errors[403],
    409: errors[409],
  },
});

registry.registerPath({
  method: "post",
  path: "/api/daily-reports/{id}/submit",
  tags: ["daily-reports"],
  security: [{ [cookieAuth.name]: [] }],
  request: { params: IdParamSchema },
  responses: {
    200: { description: "提出成功", content: { "application/json": { schema: DailyReportDetailSchema } } },
    401: errors[401],
    403: errors[403],
    409: errors[409],
  },
});

registry.registerPath({
  method: "post",
  path: "/api/daily-reports/{id}/approve",
  tags: ["daily-reports"],
  security: [{ [cookieAuth.name]: [] }],
  request: { params: IdParamSchema, body: jsonBody(ApproveRequestSchema) },
  responses: {
    200: { description: "承認成功", content: { "application/json": { schema: DailyReportDetailSchema } } },
    400: errors[400],
    401: errors[401],
    403: errors[403],
    409: errors[409],
  },
});

registry.registerPath({
  method: "post",
  path: "/api/daily-reports/{id}/reject",
  tags: ["daily-reports"],
  security: [{ [cookieAuth.name]: [] }],
  request: { params: IdParamSchema, body: jsonBody(RejectRequestSchema) },
  responses: {
    200: { description: "差し戻し成功", content: { "application/json": { schema: DailyReportDetailSchema } } },
    401: errors[401],
    403: errors[403],
    409: errors[409],
  },
});
