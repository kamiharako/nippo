import { listAllCustomersForSelect } from "@/lib/data/customers";
import { ReportForm } from "../report-form";

export default async function NewReportPage() {
  const customers = await listAllCustomersForSelect();

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-xl font-semibold">日報作成</h1>
      <ReportForm mode="create" customers={customers} />
    </div>
  );
}
