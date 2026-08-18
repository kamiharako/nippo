import { NextResponse } from "next/server";
import { requireCurrentSalesRep, isManager } from "@/lib/auth";
import { withErrorHandling } from "@/lib/api/errors";

// docs/api-specification.md §2.3 GET /api/auth/me
export const GET = withErrorHandling(async () => {
  const salesRep = await requireCurrentSalesRep();

  return NextResponse.json({
    id: salesRep.id,
    name: salesRep.name,
    email: salesRep.email,
    manager_id: salesRep.managerId,
    is_manager: await isManager(salesRep.id),
  });
});
