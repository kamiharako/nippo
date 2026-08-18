"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

// SC05 日報確認・承認画面 のアクション部分 (docs/screen-definition.md)
export function ApprovalActions({ reportId }: { reportId: number }) {
  const router = useRouter();
  const [comment, setComment] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<"approve" | "reject" | null>(null);

  async function callAction(action: "approve" | "reject") {
    setError(null);
    if (action === "approve" && comment.trim().length === 0) {
      setError("承認する場合はコメントを入力してください");
      return;
    }

    setPending(action);
    try {
      const res = await fetch(`/api/daily-reports/${reportId}/${action}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ manager_comment: comment || undefined }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(body?.error?.message ?? "操作に失敗しました");
      }
      toast.success(action === "approve" ? "承認しました" : "差し戻しました");
      router.push("/approvals");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "操作に失敗しました");
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="space-y-3">
      <div className="space-y-2">
        <Label htmlFor="manager_comment">上長コメント</Label>
        <Textarea
          id="manager_comment"
          rows={4}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="承認時は必須です"
        />
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="flex gap-3">
        <Button onClick={() => callAction("approve")} disabled={pending !== null}>
          {pending === "approve" ? "承認中..." : "承認"}
        </Button>
        <Button variant="outline" onClick={() => callAction("reject")} disabled={pending !== null}>
          {pending === "reject" ? "差し戻し中..." : "差し戻し"}
        </Button>
      </div>
    </div>
  );
}
