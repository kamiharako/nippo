"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type NavLink = { href: string; label: string };

function buildNavLinks(isManager: boolean): NavLink[] {
  const links: NavLink[] = [
    { href: "/reports", label: "日報一覧" },
  ];
  if (isManager) {
    links.push({ href: "/approvals", label: "承認待ち" });
  }
  links.push({ href: "/customers", label: "顧客マスタ" });
  links.push({ href: "/sales-reps", label: "営業マスタ" });
  return links;
}

export function NavHeader({ name, isManager }: { name: string; isManager: boolean }) {
  const pathname = usePathname();
  const router = useRouter();
  const links = buildNavLinks(isManager);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="border-b bg-background">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-4 px-4 py-3">
        <span className="font-semibold shrink-0">営業日報システム</span>
        <nav className="flex flex-1 flex-wrap gap-1">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "rounded-md px-3 py-1.5 text-sm transition-colors hover:bg-accent hover:text-accent-foreground",
                pathname.startsWith(link.href) && "bg-accent text-accent-foreground font-medium",
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <span>{name}</span>
          <Button variant="outline" size="sm" onClick={handleLogout}>
            ログアウト
          </Button>
        </div>
      </div>
    </header>
  );
}
