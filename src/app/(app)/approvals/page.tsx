import Link from "next/link";
import type { DailyReportStatus } from "@prisma/client";
import { requireCurrentSalesRep } from "@/lib/auth";
import { listDailyReportsForManager } from "@/lib/data/daily-reports";
import { listSubordinates } from "@/lib/data/sales-reps";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusBadge } from "@/components/status-badge";
import { PaginationBar } from "@/components/pagination-bar";

type SearchParams = { sales_rep_id?: string; status?: string; date_from?: string; date_to?: string; page?: string };

function isValidStatus(value?: string): value is DailyReportStatus {
  return value === "draft" || value === "submitted" || value === "approved";
}

// SC04 承認待ち一覧画面 (docs/screen-definition.md)
export default async function ApprovalsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const currentSalesRep = await requireCurrentSalesRep();
  const sp = await searchParams;
  const page = Number(sp.page ?? "1") || 1;
  const status = isValidStatus(sp.status) ? sp.status : "submitted";

  const [subordinates, { items, pagination }] = await Promise.all([
    listSubordinates(currentSalesRep.id),
    listDailyReportsForManager(currentSalesRep.id, {
      status,
      dateFrom: sp.date_from || undefined,
      dateTo: sp.date_to || undefined,
      salesRepId: sp.sales_rep_id ? Number(sp.sales_rep_id) : undefined,
      page,
    }),
  ]);

  function buildHref(p: number) {
    const params = new URLSearchParams();
    if (sp.sales_rep_id) params.set("sales_rep_id", sp.sales_rep_id);
    if (sp.date_from) params.set("date_from", sp.date_from);
    params.set("status", status);
    if (sp.date_to) params.set("date_to", sp.date_to);
    params.set("page", String(p));
    return `/approvals?${params.toString()}`;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">承認待ち一覧</h1>

      <form method="get" className="flex flex-wrap items-end gap-3 rounded-lg border p-4">
        <div className="space-y-1">
          <label className="text-sm text-muted-foreground" htmlFor="sales_rep_id">
            営業担当者
          </label>
          <select
            id="sales_rep_id"
            name="sales_rep_id"
            defaultValue={sp.sales_rep_id ?? ""}
            className="flex h-9 rounded-md border bg-transparent px-3 text-sm"
          >
            <option value="">すべて</option>
            {subordinates.map((rep) => (
              <option key={rep.id} value={rep.id}>
                {rep.name}
              </option>
            ))}
          </select>
        </div>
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
            defaultValue={status}
            className="flex h-9 rounded-md border bg-transparent px-3 text-sm"
          >
            <option value="submitted">提出済み（要対応）</option>
            <option value="approved">承認済み</option>
            <option value="draft">下書き</option>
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
              <TableHead>営業担当者</TableHead>
              <TableHead>対象日</TableHead>
              <TableHead>ステータス</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="py-8 text-center text-muted-foreground">
                  対象の日報はありません
                </TableCell>
              </TableRow>
            )}
            {items.map((report) => (
              <TableRow key={report.id}>
                <TableCell>{report.sales_rep_name}</TableCell>
                <TableCell>{report.report_date}</TableCell>
                <TableCell>
                  <StatusBadge status={report.status} />
                </TableCell>
                <TableCell className="text-right">
                  <Button asChild variant="ghost" size="sm">
                    <Link href={`/approvals/${report.id}`}>詳細</Link>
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
