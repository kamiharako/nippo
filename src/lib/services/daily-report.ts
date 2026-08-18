import { prisma } from "@/lib/prisma";
import { forbidden, notFound } from "@/lib/api/errors";
import type { VisitInput } from "@/lib/schemas/daily-report";

export const dailyReportDetailInclude = {
  salesRep: { select: { name: true, managerId: true } },
  visits: { include: { customer: { select: { name: true } } } },
} as const;

export async function findDailyReportOrThrow(id: number) {
  const report = await prisma.dailyReport.findUnique({
    where: { id },
    include: dailyReportDetailInclude,
  });
  if (!report) throw notFound();
  return report;
}

/** docs/api-specification.md: PUT/DELETE/submit は本人のみ */
export function assertIsOwner(report: { salesRepId: number }, currentSalesRepId: number) {
  if (report.salesRepId !== currentSalesRepId) {
    throw forbidden("自分が作成した日報のみ操作できます");
  }
}

/** docs/api-specification.md: approve/reject は対象日報の上長のみ */
export function assertIsManagerOfReport(
  report: { salesRep: { managerId: number | null } },
  currentSalesRepId: number,
) {
  if (report.salesRep.managerId !== currentSalesRepId) {
    throw forbidden("この日報の上長のみ承認・差し戻しを行えます");
  }
}

export function toVisitsCreateInput(visits: VisitInput[] | undefined) {
  return (visits ?? []).map((visit, index) => ({
    customerId: visit.customer_id,
    visitContent: visit.visit_content,
    sortOrder: visit.sort_order ?? index,
  }));
}
