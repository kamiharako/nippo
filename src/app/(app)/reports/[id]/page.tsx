import { notFound } from "next/navigation";
import Link from "next/link";
import { requireCurrentSalesRep } from "@/lib/auth";
import { getDailyReportForView } from "@/lib/data/daily-reports";
import { serializeDailyReportDetail } from "@/lib/serializers";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/status-badge";

// SC03 日報詳細画面（営業向け） (docs/screen-definition.md)
export default async function ReportDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const currentSalesRep = await requireCurrentSalesRep();
  const { id } = await params;
  const reportId = Number(id);
  if (!Number.isInteger(reportId)) notFound();

  const report = await getDailyReportForView(reportId);
  if (!report) notFound();

  const isOwner = report.salesRepId === currentSalesRep.id;
  const isManagerOfReport = report.salesRep.managerId === currentSalesRep.id;
  if (!isOwner && !isManagerOfReport) notFound();

  const dto = serializeDailyReportDetail(report);

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">日報詳細</h1>
        <Button asChild variant="outline" size="sm">
          <Link href={isManagerOfReport && !isOwner ? "/approvals" : "/reports"}>一覧に戻る</Link>
        </Button>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>{dto.report_date}</CardTitle>
            <p className="text-sm text-muted-foreground">{dto.sales_rep_name}</p>
          </div>
          <StatusBadge status={dto.status} />
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <dl className="grid grid-cols-2 gap-2 text-muted-foreground">
            <dt>提出日時</dt>
            <dd>{dto.submitted_at ?? "-"}</dd>
            <dt>承認日時</dt>
            <dd>{dto.approved_at ?? "-"}</dd>
          </dl>

          <div>
            <h2 className="font-medium">Problem（今の課題・相談）</h2>
            <p className="whitespace-pre-wrap text-muted-foreground">{dto.problem || "-"}</p>
          </div>

          <div>
            <h2 className="font-medium">Plan（明日やること）</h2>
            <p className="whitespace-pre-wrap text-muted-foreground">{dto.plan || "-"}</p>
          </div>

          <div>
            <h2 className="font-medium">訪問報告</h2>
            {dto.visits.length === 0 ? (
              <p className="text-muted-foreground">訪問報告はありません</p>
            ) : (
              <ul className="space-y-2">
                {dto.visits.map((visit) => (
                  <li key={visit.id} className="rounded-md border p-3">
                    <p className="font-medium">{visit.customer_name}</p>
                    <p className="whitespace-pre-wrap text-muted-foreground">{visit.visit_content}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <h2 className="font-medium">上長コメント</h2>
            <p className="whitespace-pre-wrap text-muted-foreground">{dto.manager_comment || "未コメント"}</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
