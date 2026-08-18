import { prisma } from "@/lib/prisma";
import { serializeSalesRep } from "@/lib/serializers";

export async function listSalesReps({ name, page = 1, perPage = 20 }: { name?: string; page?: number; perPage?: number } = {}) {
  const where = name ? { name: { contains: name, mode: "insensitive" as const } } : {};

  const [total, salesReps] = await Promise.all([
    prisma.salesRep.count({ where }),
    prisma.salesRep.findMany({
      where,
      include: { manager: { select: { name: true } } },
      orderBy: { id: "asc" },
      skip: (page - 1) * perPage,
      take: perPage,
    }),
  ]);

  return { items: salesReps.map(serializeSalesRep), pagination: { page, perPage, total } };
}

export async function getSalesRep(id: number) {
  const salesRep = await prisma.salesRep.findUnique({
    where: { id },
    include: { manager: { select: { name: true } } },
  });
  return salesRep ? serializeSalesRep(salesRep) : null;
}

export async function listSubordinates(managerId: number) {
  return prisma.salesRep.findMany({
    where: { managerId },
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });
}

export async function listAllSalesRepsForSelect(excludeId?: number) {
  return prisma.salesRep.findMany({
    where: excludeId ? { id: { not: excludeId } } : undefined,
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });
}
