import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSession, verifyPassword, SESSION_COOKIE_NAME, SESSION_COOKIE_OPTIONS, isManager } from "@/lib/auth";
import { withErrorHandling, invalidCredentials } from "@/lib/api/errors";
import { LoginRequestSchema } from "@/lib/schemas/auth";

// docs/api-specification.md §2.1 POST /api/auth/login
export const POST = withErrorHandling(async (req: Request) => {
  const body = LoginRequestSchema.parse(await req.json());

  const salesRep = await prisma.salesRep.findUnique({ where: { email: body.email } });
  if (!salesRep) throw invalidCredentials();

  const passwordOk = await verifyPassword(body.password, salesRep.passwordHash);
  if (!passwordOk) throw invalidCredentials();

  const session = await createSession(salesRep.id);
  await prisma.salesRep.update({ where: { id: salesRep.id }, data: { lastLoginAt: new Date() } });

  const res = NextResponse.json({
    id: salesRep.id,
    name: salesRep.name,
    email: salesRep.email,
    manager_id: salesRep.managerId,
    is_manager: await isManager(salesRep.id),
  });
  res.cookies.set(SESSION_COOKIE_NAME, session.id, {
    ...SESSION_COOKIE_OPTIONS,
    expires: session.expiresAt,
  });
  return res;
});
