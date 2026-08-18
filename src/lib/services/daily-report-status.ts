import type { DailyReportStatus } from "@prisma/client";
import { invalidStatusTransition } from "@/lib/api/errors";

// docs/test-specification.md §3 日報ステータス遷移テストマトリクス
export type DailyReportAction = "edit" | "delete" | "submit" | "approve" | "reject";

const REQUIRED_STATUS: Record<DailyReportAction, DailyReportStatus> = {
  edit: "draft",
  delete: "draft",
  submit: "draft",
  approve: "submitted",
  reject: "submitted",
};

const ACTION_MESSAGE: Record<DailyReportAction, string> = {
  edit: "下書き状態の日報のみ編集できます",
  delete: "下書き状態の日報のみ削除できます",
  submit: "下書き状態の日報のみ提出できます",
  approve: "提出済みの日報のみ承認できます",
  reject: "提出済みの日報のみ差し戻せます",
};

export function canPerformAction(status: DailyReportStatus, action: DailyReportAction): boolean {
  return REQUIRED_STATUS[action] === status;
}

export function assertCanPerformAction(status: DailyReportStatus, action: DailyReportAction): void {
  if (!canPerformAction(status, action)) {
    throw invalidStatusTransition(ACTION_MESSAGE[action]);
  }
}
