import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireCurrentSalesRep, hashPassword } from "@/lib/auth";
import { withErrorHandling, conflict, notFound } from "@/lib/api/errors";
import { serializeSalesRep } from "@/lib/serializers";
import { IdParamSchema } from "@/lib/schemas/common";
import { SalesRepUpdateSchema } from "@/lib/schemas/sales-rep";

type Context = { params: Promise<{ id: string }> };

// docs/api-specification.md §3.2 GET /api/sales-reps/{id}
export const GET = withErrorHandling(async (_req: Request, { params }: Context) => {
  await requireCurrentSalesRep();
  const { id } = IdParamSchema.parse(await params);

  const salesRep = await prisma.salesRep.findUnique({
    where: { id },
    include: { manager: { select: { name: true } } },
  });
  if (!salesRep) throw notFound();

  return NextResponse.json(serializeSalesRep(salesRep));
});

// docs/api-specification.md §3.4 PUT /api/sales-reps/{id}
export const PUT = withErrorHandling(async (req: Request, { params }: Context) => {
  await requireCurrentSalesRep();
  const { id } = IdParamSchema.parse(await params);
  const body = SalesRepUpdateSchema.parse(await req.json());

  const existing = await prisma.salesRep.findUnique({ where: { id } });
  if (!existing) throw notFound();

  const salesRep = await prisma.salesRep
    .update({
      where: { id },
      data: {
        name: body.name,
        email: body.email,
        managerId: body.manager_id ?? null,
        ...(body.password ? { passwordHash: await hashPassword(body.password) } : {}),
      },
      include: { manager: { select: { name: true } } },
    })
    .catch((err) => {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        throw conflict("このメールアドレスは既に登録されています");
      }
      throw err;
    });

  return NextResponse.json(serializeSalesRep(salesRep));
});

// docs/api-specification.md §3.5 DELETE /api/sales-reps/{id}
export const DELETE = withErrorHandling(async (_req: Request, { params }: Context) => {
  await requireCurrentSalesRep();
  const { id } = IdParamSchema.parse(await params);

  const existing = await prisma.salesRep.findUnique({ where: { id } });
  if (!existing) throw notFound();

  await prisma.salesRep.delete({ where: { id } }).catch((err) => {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2003") {
      throw conflict("この営業担当者は日報または他の営業担当者の上長として参照されているため削除できません");
    }
    throw err;
  });

  return new NextResponse(null, { status: 204 });
});
