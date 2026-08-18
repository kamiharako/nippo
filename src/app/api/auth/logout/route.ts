import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { destroySession, SESSION_COOKIE_NAME } from "@/lib/auth";
import { withErrorHandling } from "@/lib/api/errors";

// docs/api-specification.md §2.2 POST /api/auth/logout
export const POST = withErrorHandling(async () => {
  const store = await cookies();
  const sessionId = store.get(SESSION_COOKIE_NAME)?.value;
  if (sessionId) await destroySession(sessionId);

  const res = new NextResponse(null, { status: 204 });
  res.cookies.delete(SESSION_COOKIE_NAME);
  return res;
});
