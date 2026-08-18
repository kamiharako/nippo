import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireCurrentSalesRep, hashPassword } from "@/lib/auth";
import { withErrorHandling, conflict } from "@/lib/api/errors";
import { serializeSalesRep } from "@/lib/serializers";
import { SalesRepCreateSchema, SalesRepListQuerySchema } from "@/lib/schemas/sales-rep";

// docs/api-specification.md §3.1 GET /api/sales-reps
export const GET = withErrorHandling(async (req: Request) => {
  await requireCurrentSalesRep();

  const { searchParams } = new URL(req.url);
  const query = SalesRepListQuerySchema.parse(Object.fromEntries(searchParams));

  const where: Prisma.SalesRepWhereInput = query.name
    ? { name: { contains: query.name, mode: "insensitive" } }
    : {};

  const [total, salesReps] = await Promise.all([
    prisma.salesRep.count({ where }),
    prisma.salesRep.findMany({
      where,
      include: { manager: { select: { name: true } } },
      orderBy: { id: "asc" },
      skip: (query.page - 1) * query.per_page,
      take: query.per_page,
    }),
  ]);

  return NextResponse.json({
    data: salesReps.map(serializeSalesRep),
    pagination: { page: query.page, per_page: query.per_page, total },
  });
});

// docs/api-specification.md §3.3 POST /api/sales-reps
export const POST = withErrorHandling(async (req: Request) => {
  await requireCurrentSalesRep();

  const body = SalesRepCreateSchema.parse(await req.json());

  const passwordHash = await hashPassword(body.password);

  const salesRep = await prisma.salesRep
    .create({
      data: {
        name: body.name,
        email: body.email,
        passwordHash,
        managerId: body.manager_id ?? null,
      },
      include: { manager: { select: { name: true } } },
    })
    .catch((err) => {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        throw conflict("このメールアドレスは既に登録されています");
      }
      throw err;
    });

  return NextResponse.json(serializeSalesRep(salesRep), { status: 201 });
});
