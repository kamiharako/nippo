import Link from "next/link";
import { Button } from "@/components/ui/button";

export function PaginationBar({
  page,
  perPage,
  total,
  buildHref,
}: {
  page: number;
  perPage: number;
  total: number;
  buildHref: (page: number) => string;
}) {
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  if (totalPages <= 1) return null;

  return (
    <div className="flex items-center justify-between pt-4 text-sm text-muted-foreground">
      <span>
        全{total}件中 {(page - 1) * perPage + 1}–{Math.min(page * perPage, total)}件を表示
      </span>
      <div className="flex items-center gap-2">
        {page > 1 ? (
          <Button asChild variant="outline" size="sm">
            <Link href={buildHref(page - 1)}>前へ</Link>
          </Button>
        ) : (
          <Button variant="outline" size="sm" disabled>
            前へ
          </Button>
        )}
        <span className="px-2">
          {page} / {totalPages}
        </span>
        {page < totalPages ? (
          <Button asChild variant="outline" size="sm">
            <Link href={buildHref(page + 1)}>次へ</Link>
          </Button>
        ) : (
          <Button variant="outline" size="sm" disabled>
            次へ
          </Button>
        )}
      </div>
    </div>
  );
}
