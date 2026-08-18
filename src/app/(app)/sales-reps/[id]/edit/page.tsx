import { notFound } from "next/navigation";
import { getSalesRep, listAllSalesRepsForSelect } from "@/lib/data/sales-reps";
import { SalesRepForm } from "../../sales-rep-form";

export default async function EditSalesRepPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const salesRepId = Number(id);
  if (!Number.isInteger(salesRepId)) notFound();

  const [salesRep, managers] = await Promise.all([getSalesRep(salesRepId), listAllSalesRepsForSelect(salesRepId)]);
  if (!salesRep) notFound();

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">営業担当者編集</h1>
      <SalesRepForm
        mode="edit"
        salesRepId={salesRep.id}
        managers={managers}
        defaultValues={{
          name: salesRep.name,
          email: salesRep.email,
          manager_id: salesRep.manager_id != null ? String(salesRep.manager_id) : "",
        }}
      />
    </div>
  );
}
