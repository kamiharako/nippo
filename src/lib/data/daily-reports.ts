import { Prisma, type DailyReportStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { serializeDailyReportListItem } from "@/lib/serializers";
import { dailyReportDetailInclude } from "@/lib/services/daily-report";

export type DailyReportListFilters = {
  status?: DailyReportStatus;
  dateFrom?: string;
  dateTo?: string;
  salesRepId?: number;
  page?: number;
  perPage?: number;
};

async function listDailyReportsWhere(baseWhere: Prisma.DailyReportWhereInput, filters: DailyReportListFilters) {
  const page = filters.page ?? 1;
  const perPage = filters.perPage ?? 20;
  const where: Prisma.DailyReportWhereInput = { ...baseWhere };
  if (filters.salesRepId) where.salesRepId = filters.salesRepId;
  if (filters.status) where.status = filters.status;
  if (filters.dateFrom || filters.dateTo) {
    where.reportDate = {
      ...(filters.dateFrom ? { gte: new Date(filters.dateFrom) } : {}),
      ...(filters.dateTo ? { lte: new Date(filters.dateTo) } : {}),
    };
  }

  const [total, reports] = await Promise.all([
    prisma.dailyReport.count({ where }),
    prisma.dailyReport.findMany({
      where,
      include: { salesRep: { select: { name: true } } },
      orderBy: [{ reportDate: "desc" }, { id: "desc" }],
      skip: (page - 1) * perPage,
      take: perPage,
    }),
  ]);

  return {
    items: reports.map(serializeDailyReportListItem),
    pagination: { page, perPage, total },
  };
}

/** SC01: 自分が作成した日報の一覧 */
export function listDailyReportsBySalesRep(salesRepId: number, filters: DailyReportListFilters = {}) {
  return listDailyReportsWhere({ salesRepId }, filters);
}

/** SC04: 自分が上長として紐づく部下の日報一覧 */
export function listDailyReportsForManager(managerId: number, filters: DailyReportListFilters = {}) {
  return listDailyReportsWhere({ salesRep: { managerId } }, filters);
}

/** SC02/SC03/SC05: 詳細表示用。見つからない場合は null */
export async function getDailyReportForView(id: number) {
  const report = await prisma.dailyReport.findUnique({
    where: { id },
    include: dailyReportDetailInclude,
  });
  return report;
}
