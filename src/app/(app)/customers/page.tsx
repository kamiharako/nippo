import Link from "next/link";
import { listCustomers } from "@/lib/data/customers";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PaginationBar } from "@/components/pagination-bar";

type SearchParams = { name?: string; page?: string };

// SC06 顧客マスタ一覧画面 (docs/screen-definition.md)
export default async function CustomersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const page = Number(sp.page ?? "1") || 1;

  const { items, pagination } = await listCustomers({ name: sp.name || undefined, page });

  function buildHref(p: number) {
    const params = new URLSearchParams();
    if (sp.name) params.set("name", sp.name);
    params.set("page", String(p));
    return `/customers?${params.toString()}`;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">顧客マスタ</h1>
        <Button asChild>
          <Link href="/customers/new">新規登録</Link>
        </Button>
      </div>

      <form method="get" className="flex flex-wrap items-end gap-3 rounded-lg border p-4">
        <div className="space-y-1">
          <label className="text-sm text-muted-foreground" htmlFor="name">
            顧客名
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
              <TableHead>顧客名</TableHead>
              <TableHead>担当者名</TableHead>
              <TableHead>電話番号</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="py-8 text-center text-muted-foreground">
                  顧客が登録されていません
                </TableCell>
              </TableRow>
            )}
            {items.map((customer) => (
              <TableRow key={customer.id}>
                <TableCell>{customer.name}</TableCell>
                <TableCell>{customer.contact_person ?? "-"}</TableCell>
                <TableCell>{customer.phone ?? "-"}</TableCell>
                <TableCell className="text-right">
                  <Button asChild variant="ghost" size="sm">
                    <Link href={`/customers/${customer.id}/edit`}>編集</Link>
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
