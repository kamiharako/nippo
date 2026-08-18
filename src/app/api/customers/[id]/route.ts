import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireCurrentSalesRep } from "@/lib/auth";
import { withErrorHandling, conflict, notFound } from "@/lib/api/errors";
import { serializeCustomer } from "@/lib/serializers";
import { IdParamSchema } from "@/lib/schemas/common";
import { CustomerWriteSchema } from "@/lib/schemas/customer";

type Context = { params: Promise<{ id: string }> };

// docs/api-specification.md §4.2 GET /api/customers/{id}
export const GET = withErrorHandling(async (_req: Request, { params }: Context) => {
  await requireCurrentSalesRep();
  const { id } = IdParamSchema.parse(await params);

  const customer = await prisma.customer.findUnique({ where: { id } });
  if (!customer) throw notFound();

  return NextResponse.json(serializeCustomer(customer));
});

// docs/api-specification.md §4.4 PUT /api/customers/{id}
export const PUT = withErrorHandling(async (req: Request, { params }: Context) => {
  await requireCurrentSalesRep();
  const { id } = IdParamSchema.parse(await params);
  const body = CustomerWriteSchema.parse(await req.json());

  const existing = await prisma.customer.findUnique({ where: { id } });
  if (!existing) throw notFound();

  const customer = await prisma.customer.update({
    where: { id },
    data: {
      name: body.name,
      contactPerson: body.contact_person,
      phone: body.phone,
      address: body.address,
    },
  });

  return NextResponse.json(serializeCustomer(customer));
});

// docs/api-specification.md §4.5 DELETE /api/customers/{id}
export const DELETE = withErrorHandling(async (_req: Request, { params }: Context) => {
  await requireCurrentSalesRep();
  const { id } = IdParamSchema.parse(await params);

  const existing = await prisma.customer.findUnique({ where: { id } });
  if (!existing) throw notFound();

  await prisma.customer.delete({ where: { id } }).catch((err) => {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2003") {
      throw conflict("この顧客は訪問報告から参照されているため削除できません");
    }
    throw err;
  });

  return new NextResponse(null, { status: 204 });
});
