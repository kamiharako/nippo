import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireCurrentSalesRep } from "@/lib/auth";
import { withErrorHandling } from "@/lib/api/errors";
import { serializeDailyReportDetail } from "@/lib/serializers";
import { assertIsManagerOfReport, dailyReportDetailInclude, findDailyReportOrThrow } from "@/lib/services/daily-report";
import { assertCanPerformAction } from "@/lib/services/daily-report-status";
import { IdParamSchema } from "@/lib/schemas/common";
import { ApproveRequestSchema } from "@/lib/schemas/daily-report";

type Context = { params: Promise<{ id: string }> };

// docs/api-specification.md §5.7 POST /api/daily-reports/{id}/approve
export const POST = withErrorHandling(async (req: Request, { params }: Context) => {
  const currentSalesRep = await requireCurrentSalesRep();
  const { id } = IdParamSchema.parse(await params);
  const body = ApproveRequestSchema.parse(await req.json());

  const existing = await findDailyReportOrThrow(id);
  assertIsManagerOfReport(existing, currentSalesRep.id);
  assertCanPerformAction(existing.status, "approve");

  const now = new Date();
  const report = await prisma.dailyReport.update({
    where: { id },
    data: {
      status: "approved",
      approvedAt: now,
      managerComment: body.manager_comment,
      commentedAt: now,
    },
    include: dailyReportDetailInclude,
  });

  return NextResponse.json(serializeDailyReportDetail(report));
});
