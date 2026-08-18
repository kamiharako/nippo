import { notFound } from "next/navigation";
import { getCustomer } from "@/lib/data/customers";
import { CustomerForm } from "../../customer-form";

export default async function EditCustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const customerId = Number(id);
  if (!Number.isInteger(customerId)) notFound();

  const customer = await getCustomer(customerId);
  if (!customer) notFound();

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">顧客編集</h1>
      <CustomerForm
        mode="edit"
        customerId={customer.id}
        defaultValues={{
          name: customer.name,
          contact_person: customer.contact_person ?? "",
          phone: customer.phone ?? "",
          address: customer.address ?? "",
        }}
      />
    </div>
  );
}
