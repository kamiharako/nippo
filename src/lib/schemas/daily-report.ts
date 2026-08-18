import { z } from "@/lib/zod";
import { registry } from "@/lib/openapi/registry";

// docs/requirements.md §4 ステータス遷移
export const DailyReportStatusSchema = z.enum(["draft", "submitted", "approved"]);

// docs/api-specification.md §5.2 のvisits要素
export const VisitSchema = registry.register(
  "Visit",
  z.object({
    id: z.number().int(),
    customer_id: z.number().int(),
    customer_name: z.string(),
    visit_content: z.string(),
    sort_order: z.number().int(),
  }).openapi("Visit"),
);

export const VisitInputSchema = registry.register(
  "VisitInput",
  z.object({
    customer_id: z.number().int().positive(),
    visit_content: z.string().min(1),
    sort_order: z.number().int().optional(),
  }).openapi("VisitInput"),
);
export type VisitInput = z.infer<typeof VisitInputSchema>;

// docs/api-specification.md §5.1 一覧
export const DailyReportListItemSchema = registry.register(
  "DailyReportListItem",
  z.object({
    id: z.number().int(),
    sales_rep_id: z.number().int(),
    sales_rep_name: z.string(),
    report_date: z.string(),
    status: DailyReportStatusSchema,
    submitted_at: z.string().nullable(),
    approved_at: z.string().nullable(),
    has_manager_comment: z.boolean(),
  }).openapi("DailyReportListItem"),
);

// docs/api-specification.md §5.2 詳細
export const DailyReportDetailSchema = registry.register(
  "DailyReportDetail",
  z.object({
    id: z.number().int(),
    sales_rep_id: z.number().int(),
    sales_rep_name: z.string(),
    report_date: z.string(),
    problem: z.string().nullable(),
    plan: z.string().nullable(),
    status: DailyReportStatusSchema,
    submitted_at: z.string().nullable(),
    approved_at: z.string().nullable(),
    manager_comment: z.string().nullable(),
    commented_at: z.string().nullable(),
    visits: z.array(VisitSchema),
  }).openapi("DailyReportDetail"),
);

// docs/api-specification.md §5.3/5.4 作成・更新
export const DailyReportWriteSchema = registry.register(
  "DailyReportWrite",
  z.object({
    report_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "YYYY-MM-DD形式で入力してください"),
    problem: z.string().optional(),
    plan: z.string().optional(),
    visits: z.array(VisitInputSchema).optional(),
  }).openapi("DailyReportWrite"),
);
export type DailyReportWriteInput = z.infer<typeof DailyReportWriteSchema>;

// docs/api-specification.md §5.7 承認
export const ApproveRequestSchema = registry.register(
  "ApproveRequest",
  z.object({
    manager_comment: z.string().min(1),
  }).openapi("ApproveRequest"),
);

// docs/api-specification.md §5.8 差し戻し
export const RejectRequestSchema = registry.register(
  "RejectRequest",
  z.object({
    manager_comment: z.string().optional(),
  }).openapi("RejectRequest"),
);

export const DailyReportListQuerySchema = z.object({
  sales_rep_id: z.coerce.number().int().positive().optional(),
  manager_id: z.coerce.number().int().positive().optional(),
  status: DailyReportStatusSchema.optional(),
  date_from: z.string().optional(),
  date_to: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  per_page: z.coerce.number().int().min(1).max(100).default(20),
});
