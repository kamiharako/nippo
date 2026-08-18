import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getCurrentSalesRep, isManager } from "@/lib/auth";
import { landingPathForRole } from "@/lib/landing";
import { LoginForm } from "./login-form";

export default async function LoginPage() {
  const currentSalesRep = await getCurrentSalesRep();
  if (currentSalesRep) redirect(landingPathForRole(await isManager(currentSalesRep.id)));

  return (
    <div className="flex flex-1 items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>営業日報システム</CardTitle>
          <CardDescription>メールアドレスとパスワードでログインしてください</CardDescription>
        </CardHeader>
        <CardContent>
          <Suspense>
            <LoginForm />
          </Suspense>
        </CardContent>
      </Card>
    </div>
  );
}
