import Link from "next/link";
import { listSalesReps } from "@/lib/data/sales-reps";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PaginationBar } from "@/components/pagination-bar";

type SearchParams = { name?: string; page?: string };

// SC08 営業マスタ一覧画面 (docs/screen-definition.md)
export default async function SalesRepsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const page = Number(sp.page ?? "1") || 1;

  const { items, pagination } = await listSalesReps({ name: sp.name || undefined, page });

  function buildHref(p: number) {
    const params = new URLSearchParams();
    if (sp.name) params.set("name", sp.name);
    params.set("page", String(p));
    return `/sales-reps?${params.toString()}`;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">営業マスタ</h1>
        <Button asChild>
          <Link href="/sales-reps/new">新規登録</Link>
        </Button>
      </div>

      <form method="get" className="flex flex-wrap items-end gap-3 rounded-lg border p-4">
        <div className="space-y-1">
          <label className="text-sm text-muted-foreground" htmlFor="name">
            氏名
          </label>
          <input
            id="name"
            name="name"
            type="text"
            defaultValue={sp.name}
            placeholder="部分一致で検索"
            className="flex h-9 w-64 rounded-md border bg-transparent px-3 text-sm"
          />
        </div>
        <Button type="submit" variant="secondary">
          検索
        </Button>
      </form>

      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>氏名</TableHead>
              <TableHead>メールアドレス</TableHead>
              <TableHead>上長</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="py-8 text-center text-muted-foreground">
                  営業担当者が登録されていません
                </TableCell>
              </TableRow>
            )}
            {items.map((rep) => (
              <TableRow key={rep.id}>
                <TableCell>{rep.name}</TableCell>
                <TableCell>{rep.email}</TableCell>
                <TableCell>{rep.manager_name ?? "-"}</TableCell>
                <TableCell className="text-right">
                  <Button asChild variant="ghost" size="sm">
                    <Link href={`/sales-reps/${rep.id}/edit`}>編集</Link>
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
