"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const VisitFormSchema = z.object({
  customer_id: z.string().min(1, "顧客を選択してください"),
  visit_content: z.string().min(1, "訪問内容を入力してください"),
});

const ReportFormSchema = z.object({
  report_date: z.string().min(1, "対象日を入力してください"),
  problem: z.string().optional(),
  plan: z.string().optional(),
  visits: z.array(VisitFormSchema),
});

type ReportFormValues = z.infer<typeof ReportFormSchema>;

type CustomerOption = { id: number; name: string };

type ReportFormProps = {
  mode: "create" | "edit";
  reportId?: number;
  customers: CustomerOption[];
  defaultValues?: Partial<ReportFormValues>;
};

// SC02 日報作成・編集画面 (docs/screen-definition.md)
export function ReportForm({ mode, reportId, customers, defaultValues }: ReportFormProps) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);

  const form = useForm<ReportFormValues>({
    resolver: zodResolver(ReportFormSchema),
    defaultValues: {
      report_date: defaultValues?.report_date ?? new Date().toISOString().slice(0, 10),
      problem: defaultValues?.problem ?? "",
      plan: defaultValues?.plan ?? "",
      visits: defaultValues?.visits ?? [],
    },
  });

  const { fields, append, remove } = useFieldArray({ control: form.control, name: "visits" });

  async function persist(values: ReportFormValues): Promise<{ id: number }> {
    const payload = {
      report_date: values.report_date,
      problem: values.problem || undefined,
      plan: values.plan || undefined,
      visits: values.visits.map((visit, index) => ({
        customer_id: Number(visit.customer_id),
        visit_content: visit.visit_content,
        sort_order: index,
      })),
    };

    const url = mode === "create" ? "/api/daily-reports" : `/api/daily-reports/${reportId}`;
    const res = await fetch(url, {
      method: mode === "create" ? "POST" : "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const body = await res.json().catch(() => null);
    if (!res.ok) {
      throw new Error(body?.error?.message ?? "保存に失敗しました");
    }
    return body as { id: number };
  }

  const onSaveDraft = form.handleSubmit(async (values) => {
    setServerError(null);
    try {
      await persist(values);
      toast.success("下書きを保存しました");
      router.push("/reports");
      router.refresh();
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "保存に失敗しました");
    }
  });

  const onSubmitReport = form.handleSubmit(async (values) => {
    setServerError(null);
    if (values.visits.length === 0) {
      setServerError("訪問報告を1件以上入力してください");
      return;
    }
    try {
      const saved = await persist(values);
      const submitRes = await fetch(`/api/daily-reports/${saved.id}/submit`, { method: "POST" });
      if (!submitRes.ok) {
        const body = await submitRes.json().catch(() => null);
        throw new Error(body?.error?.message ?? "提出に失敗しました");
      }
      toast.success("日報を提出しました");
      router.push("/reports");
      router.refresh();
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "提出に失敗しました");
    }
  });

  return (
    <form className="space-y-6" onSubmit={(e) => e.preventDefault()}>
      <div className="max-w-xs space-y-2">
        <Label htmlFor="report_date">対象日</Label>
        <Input id="report_date" type="date" {...form.register("report_date")} />
        {form.formState.errors.report_date && (
          <p className="text-sm text-destructive">{form.formState.errors.report_date.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="problem">Problem（今の課題・相談）</Label>
        <Textarea id="problem" rows={3} {...form.register("problem")} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="plan">Plan（明日やること）</Label>
        <Textarea id="plan" rows={3} {...form.register("plan")} />
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label>訪問報告</Label>
          <Button type="button" variant="outline" size="sm" onClick={() => append({ customer_id: "", visit_content: "" })}>
            行追加
          </Button>
        </div>

        {fields.length === 0 && (
          <p className="text-sm text-muted-foreground">訪問報告がありません。「行追加」から追加してください。</p>
        )}

        {fields.map((field, index) => (
          <Card key={field.id}>
            <CardContent className="grid gap-3 pt-4 sm:grid-cols-[1fr_2fr_auto]">
              <div className="space-y-1">
                <Label>顧客</Label>
                <Select
                  value={form.watch(`visits.${index}.customer_id`)}
                  onValueChange={(value) =>
                    form.setValue(`visits.${index}.customer_id`, value, { shouldValidate: true })
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="選択してください" />
                  </SelectTrigger>
                  <SelectContent>
                    {customers.map((customer) => (
                      <SelectItem key={customer.id} value={String(customer.id)}>
                        {customer.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {form.formState.errors.visits?.[index]?.customer_id && (
                  <p className="text-sm text-destructive">
                    {form.formState.errors.visits[index]?.customer_id?.message}
                  </p>
                )}
              </div>
              <div className="space-y-1">
                <Label>訪問内容</Label>
                <Textarea rows={2} {...form.register(`visits.${index}.visit_content`)} />
                {form.formState.errors.visits?.[index]?.visit_content && (
                  <p className="text-sm text-destructive">
                    {form.formState.errors.visits[index]?.visit_content?.message}
                  </p>
                )}
              </div>
              <div className="flex items-start justify-end pt-6">
                <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)} aria-label="行削除">
                  <Trash2 className="size-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {serverError && <p className="text-sm text-destructive">{serverError}</p>}

      <div className="flex gap-3">
        <Button type="button" variant="secondary" disabled={form.formState.isSubmitting} onClick={onSaveDraft}>
          下書き保存
        </Button>
        <Button type="button" disabled={form.formState.isSubmitting} onClick={onSubmitReport}>
          提出
        </Button>
      </div>
    </form>
  );
}
