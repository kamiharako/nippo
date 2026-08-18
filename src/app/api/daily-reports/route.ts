import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireCurrentSalesRep } from "@/lib/auth";
import { withErrorHandling, forbidden, conflict } from "@/lib/api/errors";
import { serializeDailyReportDetail, serializeDailyReportListItem } from "@/lib/serializers";
import { dailyReportDetailInclude, toVisitsCreateInput } from "@/lib/services/daily-report";
import { DailyReportListQuerySchema, DailyReportWriteSchema } from "@/lib/schemas/daily-report";

// docs/api-specification.md §5.1 GET /api/daily-reports
export const GET = withErrorHandling(async (req: Request) => {
  const currentSalesRep = await requireCurrentSalesRep();

  const { searchParams } = new URL(req.url);
  const query = DailyReportListQuerySchema.parse(Object.fromEntries(searchParams));

  const where: Prisma.DailyReportWhereInput = {};

  if (query.manager_id != null) {
    // SC04: 承認待ち一覧。自分が上長として紐づく部下の日報のみ閲覧可能
    if (query.manager_id !== currentSalesRep.id) {
      throw forbidden("自分が上長である営業担当者の日報のみ一覧できます");
    }
    where.salesRep = { managerId: query.manager_id };
  } else {
    const targetSalesRepId = query.sales_rep_id ?? currentSalesRep.id;
    if (targetSalesRepId !== currentSalesRep.id) {
      const targetIsMySubordinate = await prisma.salesRep.findFirst({
        where: { id: targetSalesRepId, managerId: currentSalesRep.id },
        select: { id: true },
      });
      if (!targetIsMySubordinate) {
        throw forbidden("自分の日報、または自分が上長である営業担当者の日報のみ閲覧できます");
      }
    }
    where.salesRepId = targetSalesRepId;
  }

  if (query.status) where.status = query.status;
  if (query.date_from || query.date_to) {
    where.reportDate = {
      ...(query.date_from ? { gte: new Date(query.date_from) } : {}),
      ...(query.date_to ? { lte: new Date(query.date_to) } : {}),
    };
  }

  const [total, reports] = await Promise.all([
    prisma.dailyReport.count({ where }),
    prisma.dailyReport.findMany({
      where,
      include: { salesRep: { select: { name: true } } },
      orderBy: [{ reportDate: "desc" }, { id: "desc" }],
      skip: (query.page - 1) * query.per_page,
      take: query.per_page,
    }),
  ]);

  return NextResponse.json({
    data: reports.map(serializeDailyReportListItem),
    pagination: { page: query.page, per_page: query.per_page, total },
  });
});

// docs/api-specification.md §5.3 POST /api/daily-reports
export const POST = withErrorHandling(async (req: Request) => {
  const currentSalesRep = await requireCurrentSalesRep();
  const body = DailyReportWriteSchema.parse(await req.json());

  const report = await prisma.dailyReport
    .create({
      data: {
        salesRepId: currentSalesRep.id,
        reportDate: new Date(body.report_date),
        problem: body.problem,
        plan: body.plan,
        status: "draft",
        visits: { create: toVisitsCreateInput(body.visits) },
      },
      include: dailyReportDetailInclude,
    })
    .catch((err) => {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        throw conflict("この対象日の日報は既に作成されています");
      }
      throw err;
    });

  return NextResponse.json(serializeDailyReportDetail(report), { status: 201 });
});
