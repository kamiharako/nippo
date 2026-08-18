import { prisma } from "@/lib/prisma";
import { serializeCustomer } from "@/lib/serializers";

export async function listCustomers({ name, page = 1, perPage = 20 }: { name?: string; page?: number; perPage?: number } = {}) {
  const where = name ? { name: { contains: name, mode: "insensitive" as const } } : {};

  const [total, customers] = await Promise.all([
    prisma.customer.count({ where }),
    prisma.customer.findMany({
      where,
      orderBy: { id: "asc" },
      skip: (page - 1) * perPage,
      take: perPage,
    }),
  ]);

  return { items: customers.map(serializeCustomer), pagination: { page, perPage, total } };
}

export async function getCustomer(id: number) {
  const customer = await prisma.customer.findUnique({ where: { id } });
  return customer ? serializeCustomer(customer) : null;
}

export async function listAllCustomersForSelect() {
  const customers = await prisma.customer.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } });
  return customers;
}
