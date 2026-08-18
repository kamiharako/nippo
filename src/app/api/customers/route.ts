import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireCurrentSalesRep } from "@/lib/auth";
import { withErrorHandling } from "@/lib/api/errors";
import { serializeCustomer } from "@/lib/serializers";
import { CustomerListQuerySchema, CustomerWriteSchema } from "@/lib/schemas/customer";

// docs/api-specification.md §4.1 GET /api/customers
export const GET = withErrorHandling(async (req: Request) => {
  await requireCurrentSalesRep();

  const { searchParams } = new URL(req.url);
  const query = CustomerListQuerySchema.parse(Object.fromEntries(searchParams));

  const where: Prisma.CustomerWhereInput = query.name
    ? { name: { contains: query.name, mode: "insensitive" } }
    : {};

  const [total, customers] = await Promise.all([
    prisma.customer.count({ where }),
    prisma.customer.findMany({
      where,
      orderBy: { id: "asc" },
      skip: (query.page - 1) * query.per_page,
      take: query.per_page,
    }),
  ]);

  return NextResponse.json({
    data: customers.map(serializeCustomer),
    pagination: { page: query.page, per_page: query.per_page, total },
  });
});

// docs/api-specification.md §4.3 POST /api/customers
export const POST = withErrorHandling(async (req: Request) => {
  await requireCurrentSalesRep();
  const body = CustomerWriteSchema.parse(await req.json());

  const customer = await prisma.customer.create({
    data: {
      name: body.name,
      contactPerson: body.contact_person,
      phone: body.phone,
      address: body.address,
    },
  });

  return NextResponse.json(serializeCustomer(customer), { status: 201 });
});
