import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireCurrentSalesRep } from "@/lib/auth";
import { withErrorHandling } from "@/lib/api/errors";
import { serializeDailyReportDetail } from "@/lib/serializers";
import { assertIsOwner, dailyReportDetailInclude, findDailyReportOrThrow } from "@/lib/services/daily-report";
import { assertCanPerformAction } from "@/lib/services/daily-report-status";
import { IdParamSchema } from "@/lib/schemas/common";

type Context = { params: Promise<{ id: string }> };

// docs/api-specification.md §5.6 POST /api/daily-reports/{id}/submit
export const POST = withErrorHandling(async (_req: Request, { params }: Context) => {
  const currentSalesRep = await requireCurrentSalesRep();
  const { id } = IdParamSchema.parse(await params);

  const existing = await findDailyReportOrThrow(id);
  assertIsOwner(existing, currentSalesRep.id);
  assertCanPerformAction(existing.status, "submit");

  const report = await prisma.dailyReport.update({
    where: { id },
    data: { status: "submitted", submittedAt: new Date() },
    include: dailyReportDetailInclude,
  });

  return NextResponse.json(serializeDailyReportDetail(report));
});
