import { redirect } from "next/navigation";
import { getCurrentSalesRep, isManager as checkIsManager } from "@/lib/auth";
import { NavHeader } from "@/components/nav-header";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const currentSalesRep = await getCurrentSalesRep();
  if (!currentSalesRep) redirect("/login");

  const managerFlag = await checkIsManager(currentSalesRep.id);

  return (
    <div className="flex min-h-full flex-1 flex-col">
      <NavHeader name={currentSalesRep.name} isManager={managerFlag} />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">{children}</main>
    </div>
  );
}
