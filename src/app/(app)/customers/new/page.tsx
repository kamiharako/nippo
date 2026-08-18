import { CustomerForm } from "../customer-form";

export default function NewCustomerPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">顧客登録</h1>
      <CustomerForm mode="create" />
    </div>
  );
}
