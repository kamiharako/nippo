"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const FormSchema = z.object({
  name: z.string().min(1, "氏名を入力してください"),
  email: z.string().email("メールアドレスの形式が正しくありません"),
  password: z.string().optional(),
  manager_id: z.string().optional(),
});

type FormValues = z.infer<typeof FormSchema>;

type ManagerOption = { id: number; name: string };

type SalesRepFormProps = {
  mode: "create" | "edit";
  salesRepId?: number;
  managers: ManagerOption[];
  defaultValues?: Partial<FormValues>;
};

// SC09 営業マスタ登録・編集画面 (docs/screen-definition.md)
export function SalesRepForm({ mode, salesRepId, managers, defaultValues }: SalesRepFormProps) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(FormSchema),
    defaultValues: {
      name: defaultValues?.name ?? "",
      email: defaultValues?.email ?? "",
      password: "",
      manager_id: defaultValues?.manager_id ?? "",
    },
  });

  async function onSubmit(values: FormValues) {
    setServerError(null);
    if (mode === "create" && (!values.password || values.password.length < 8)) {
      setError("password", { message: "8文字以上のパスワードを入力してください" });
      return;
    }
    if (values.password && values.password.length > 0 && values.password.length < 8) {
      setError("password", { message: "8文字以上のパスワードを入力してください" });
      return;
    }

    const payload = {
      name: values.name,
      email: values.email,
      manager_id: values.manager_id ? Number(values.manager_id) : null,
      ...(mode === "create"
        ? { password: values.password }
        : { password: values.password ? values.password : null }),
    };

    const url = mode === "create" ? "/api/sales-reps" : `/api/sales-reps/${salesRepId}`;
    const res = await fetch(url, {
      method: mode === "create" ? "POST" : "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => null);
      setServerError(body?.error?.message ?? "保存に失敗しました");
      return;
    }

    toast.success(mode === "create" ? "営業担当者を登録しました" : "営業担当者情報を更新しました");
    router.push("/sales-reps");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="max-w-md space-y-4">
      <div className="space-y-2">
        <Label htmlFor="name">氏名</Label>
        <Input id="name" {...register("name")} />
        {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="email">メールアドレス</Label>
        <Input id="email" type="email" {...register("email")} />
        {errors.email && <p className="text-sm text-destructive">{errors.email.message}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="password">パスワード{mode === "edit" && "（変更する場合のみ入力）"}</Label>
        <Input id="password" type="password" {...register("password")} />
        {errors.password && <p className="text-sm text-destructive">{errors.password.message}</p>}
      </div>

      <div className="space-y-2">
        <Label>上長</Label>
        <Select value={watch("manager_id") || "none"} onValueChange={(v) => setValue("manager_id", v === "none" ? "" : v)}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder="選択してください" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">上長なし</SelectItem>
            {managers.map((manager) => (
              <SelectItem key={manager.id} value={String(manager.id)}>
                {manager.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {serverError && <p className="text-sm text-destructive">{serverError}</p>}

      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? "保存中..." : "保存"}
      </Button>
    </form>
  );
}
