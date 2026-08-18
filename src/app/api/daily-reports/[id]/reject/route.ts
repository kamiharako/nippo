import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireCurrentSalesRep } from "@/lib/auth";
import { withErrorHandling } from "@/lib/api/errors";
import { serializeDailyReportDetail } from "@/lib/serializers";
import { assertIsManagerOfReport, dailyReportDetailInclude, findDailyReportOrThrow } from "@/lib/services/daily-report";
import { assertCanPerformAction } from "@/lib/services/daily-report-status";
import { IdParamSchema } from "@/lib/schemas/common";
import { RejectRequestSchema } from "@/lib/schemas/daily-report";

type Context = { params: Promise<{ id: string }> };

// docs/api-specification.md §5.8 POST /api/daily-reports/{id}/reject
export const POST = withErrorHandling(async (req: Request, { params }: Context) => {
  const currentSalesRep = await requireCurrentSalesRep();
  const { id } = IdParamSchema.parse(await params);
  const body = RejectRequestSchema.parse(await req.json());

  const existing = await findDailyReportOrThrow(id);
  assertIsManagerOfReport(existing, currentSalesRep.id);
  assertCanPerformAction(existing.status, "reject");

  const data: Prisma.DailyReportUpdateInput = {
    status: "draft",
    submittedAt: null,
  };
  if (body.manager_comment !== undefined) {
    data.managerComment = body.manager_comment;
    data.commentedAt = new Date();
  }

  const report = await prisma.dailyReport.update({
    where: { id },
    data,
    include: dailyReportDetailInclude,
  });

  return NextResponse.json(serializeDailyReportDetail(report));
});
