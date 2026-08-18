import { listAllSalesRepsForSelect } from "@/lib/data/sales-reps";
import { SalesRepForm } from "../sales-rep-form";

export default async function NewSalesRepPage() {
  const managers = await listAllSalesRepsForSelect();

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">営業担当者登録</h1>
      <SalesRepForm mode="create" managers={managers} />
    </div>
  );
}
