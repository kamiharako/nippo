"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CustomerWriteSchema, type CustomerWriteInput } from "@/lib/schemas/customer";

type CustomerFormProps = {
  mode: "create" | "edit";
  customerId?: number;
  defaultValues?: Partial<CustomerWriteInput>;
};

// SC07 顧客マスタ登録・編集画面 (docs/screen-definition.md)
export function CustomerForm({ mode, customerId, defaultValues }: CustomerFormProps) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CustomerWriteInput>({
    resolver: zodResolver(CustomerWriteSchema),
    defaultValues: {
      name: defaultValues?.name ?? "",
      contact_person: defaultValues?.contact_person ?? "",
      phone: defaultValues?.phone ?? "",
      address: defaultValues?.address ?? "",
    },
  });

  async function onSubmit(values: CustomerWriteInput) {
    setServerError(null);
    const url = mode === "create" ? "/api/customers" : `/api/customers/${customerId}`;
    const res = await fetch(url, {
      method: mode === "create" ? "POST" : "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => null);
      setServerError(body?.error?.message ?? "保存に失敗しました");
      return;
    }

    toast.success(mode === "create" ? "顧客を登録しました" : "顧客情報を更新しました");
    router.push("/customers");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="max-w-md space-y-4">
      <div className="space-y-2">
        <Label htmlFor="name">顧客名</Label>
        <Input id="name" {...register("name")} />
        {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="contact_person">担当者名</Label>
        <Input id="contact_person" {...register("contact_person")} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="phone">電話番号</Label>
        <Input id="phone" {...register("phone")} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="address">住所</Label>
        <Input id="address" {...register("address")} />
      </div>

      {serverError && <p className="text-sm text-destructive">{serverError}</p>}

      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? "保存中..." : "保存"}
      </Button>
    </form>
  );
}
