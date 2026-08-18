import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireCurrentSalesRep } from "@/lib/auth";
import { withErrorHandling, forbidden } from "@/lib/api/errors";
import { serializeDailyReportDetail } from "@/lib/serializers";
import {
  assertIsOwner,
  dailyReportDetailInclude,
  findDailyReportOrThrow,
  toVisitsCreateInput,
} from "@/lib/services/daily-report";
import { assertCanPerformAction } from "@/lib/services/daily-report-status";
import { IdParamSchema } from "@/lib/schemas/common";
import { DailyReportWriteSchema } from "@/lib/schemas/daily-report";

type Context = { params: Promise<{ id: string }> };

// docs/api-specification.md §5.2 GET /api/daily-reports/{id}
export const GET = withErrorHandling(async (_req: Request, { params }: Context) => {
  const currentSalesRep = await requireCurrentSalesRep();
  const { id } = IdParamSchema.parse(await params);

  const report = await findDailyReportOrThrow(id);

  const isOwner = report.salesRepId === currentSalesRep.id;
  const isManagerOfReport = report.salesRep.managerId === currentSalesRep.id;
  if (!isOwner && !isManagerOfReport) {
    throw forbidden("自分の日報、または自分が上長である営業担当者の日報のみ閲覧できます");
  }

  return NextResponse.json(serializeDailyReportDetail(report));
});

// docs/api-specification.md §5.4 PUT /api/daily-reports/{id}
export const PUT = withErrorHandling(async (req: Request, { params }: Context) => {
  const currentSalesRep = await requireCurrentSalesRep();
  const { id } = IdParamSchema.parse(await params);
  const body = DailyReportWriteSchema.parse(await req.json());

  const existing = await findDailyReportOrThrow(id);
  assertIsOwner(existing, currentSalesRep.id);
  assertCanPerformAction(existing.status, "edit");

  const report = await prisma.$transaction(async (tx) => {
    await tx.visitReport.deleteMany({ where: { dailyReportId: id } });
    return tx.dailyReport.update({
      where: { id },
      data: {
        reportDate: new Date(body.report_date),
        problem: body.problem,
        plan: body.plan,
        visits: { create: toVisitsCreateInput(body.visits) },
      },
      include: dailyReportDetailInclude,
    });
  });

  return NextResponse.json(serializeDailyReportDetail(report));
});

// docs/api-specification.md §5.5 DELETE /api/daily-reports/{id}
export const DELETE = withErrorHandling(async (_req: Request, { params }: Context) => {
  const currentSalesRep = await requireCurrentSalesRep();
  const { id } = IdParamSchema.parse(await params);

  const existing = await findDailyReportOrThrow(id);
  assertIsOwner(existing, currentSalesRep.id);
  assertCanPerformAction(existing.status, "delete");

  await prisma.dailyReport.delete({ where: { id } });

  return new NextResponse(null, { status: 204 });
});
