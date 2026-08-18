import { notFound, redirect } from "next/navigation";
import { requireCurrentSalesRep } from "@/lib/auth";
import { getDailyReportForView } from "@/lib/data/daily-reports";
import { listAllCustomersForSelect } from "@/lib/data/customers";
import { ReportForm } from "../../report-form";

export default async function EditReportPage({ params }: { params: Promise<{ id: string }> }) {
  const currentSalesRep = await requireCurrentSalesRep();
  const { id } = await params;
  const reportId = Number(id);
  if (!Number.isInteger(reportId)) notFound();

  const [report, customers] = await Promise.all([getDailyReportForView(reportId), listAllCustomersForSelect()]);
  if (!report) notFound();
  if (report.salesRepId !== currentSalesRep.id) notFound();
  if (report.status !== "draft") redirect(`/reports/${reportId}`);

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-xl font-semibold">日報編集</h1>
      <ReportForm
        mode="edit"
        reportId={report.id}
        customers={customers}
        defaultValues={{
          report_date: report.reportDate.toISOString().slice(0, 10),
          problem: report.problem ?? "",
          plan: report.plan ?? "",
          visits: [...report.visits]
            .sort((a, b) => a.sortOrder - b.sortOrder)
            .map((visit) => ({
              customer_id: String(visit.customerId),
              visit_content: visit.visitContent,
            })),
        }}
      />
    </div>
  );
}
