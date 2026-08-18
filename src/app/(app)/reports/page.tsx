import Link from "next/link";
import type { DailyReportStatus } from "@prisma/client";
import { requireCurrentSalesRep } from "@/lib/auth";
import { listDailyReportsBySalesRep } from "@/lib/data/daily-reports";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusBadge } from "@/components/status-badge";
import { PaginationBar } from "@/components/pagination-bar";

type SearchParams = { status?: string; date_from?: string; date_to?: string; page?: string };

function isValidStatus(value?: string): value is DailyReportStatus {
  return value === "draft" || value === "submitted" || value === "approved";
}

// SC01 日報一覧画面 (docs/screen-definition.md)
export default async function ReportsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const currentSalesRep = await requireCurrentSalesRep();
  const sp = await searchParams;
  const page = Number(sp.page ?? "1") || 1;

  const { items, pagination } = await listDailyReportsBySalesRep(currentSalesRep.id, {
    status: isValidStatus(sp.status) ? sp.status : undefined,
    dateFrom: sp.date_from || undefined,
    dateTo: sp.date_to || undefined,
    page,
  });

  function buildHref(p: number) {
    const params = new URLSearchParams();
    if (sp.status) params.set("status", sp.status);
    if (sp.date_from) params.set("date_from", sp.date_from);
    if (sp.date_to) params.set("date_to", sp.date_to);
    params.set("page", String(p));
    return `/reports?${params.toString()}`;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">日報一覧</h1>
        <Button asChild>
          <Link href="/reports/new">新規作成</Link>
        </Button>
      </div>

      <form method="get" className="flex flex-wrap items-end gap-3 rounded-lg border p-4">
        <div className="space-y-1">
          <label className="text-sm text-muted-foreground" htmlFor="date_from">
            対象期間(開始)
          </label>
          <input
            id="date_from"
            name="date_from"
            type="date"
            defaultValue={sp.date_from}
            className="flex h-9 rounded-md border bg-transparent px-3 text-sm"
          />
        </div>
        <div className="space-y-1">
          <label className="text-sm text-muted-foreground" htmlFor="date_to">
            対象期間(終了)
          </label>
          <input
            id="date_to"
            name="date_to"
            type="date"
            defaultValue={sp.date_to}
            className="flex h-9 rounded-md border bg-transparent px-3 text-sm"
          />
        </div>
        <div className="space-y-1">
          <label className="text-sm text-muted-foreground" htmlFor="status">
            ステータス
          </label>
          <select
            id="status"
            name="status"
            defaultValue={sp.status ?? ""}
            className="flex h-9 rounded-md border bg-transparent px-3 text-sm"
          >
            <option value="">すべて</option>
            <option value="draft">下書き</option>
            <option value="submitted">提出済み</option>
            <option value="approved">承認済み</option>
          </select>
        </div>
        <Button type="submit" variant="secondary">
          検索
        </Button>
      </form>

      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>対象日</TableHead>
              <TableHead>ステータス</TableHead>
              <TableHead>上長コメント</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="py-8 text-center text-muted-foreground">
                  日報がありません
                </TableCell>
              </TableRow>
            )}
            {items.map((report) => (
              <TableRow key={report.id}>
                <TableCell>{report.report_date}</TableCell>
                <TableCell>
                  <StatusBadge status={report.status} />
                </TableCell>
                <TableCell>{report.has_manager_comment ? "あり" : "-"}</TableCell>
                <TableCell className="text-right">
                  <Button asChild variant="ghost" size="sm">
                    <Link href={report.status === "draft" ? `/reports/${report.id}/edit` : `/reports/${report.id}`}>
                      {report.status === "draft" ? "編集" : "詳細"}
                    </Link>
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <PaginationBar page={pagination.page} perPage={pagination.perPage} total={pagination.total} buildHref={buildHref} />
    </div>
  );
}
