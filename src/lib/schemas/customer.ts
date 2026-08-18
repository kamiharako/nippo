import { z } from "@/lib/zod";
import { registry } from "@/lib/openapi/registry";

// docs/api-specification.md §4 顧客マスタAPI
export const CustomerSchema = registry.register(
  "Customer",
  z.object({
    id: z.number().int(),
    name: z.string(),
    contact_person: z.string().nullable(),
    phone: z.string().nullable(),
    address: z.string().nullable(),
  }).openapi("Customer"),
);
export type CustomerDto = z.infer<typeof CustomerSchema>;

export const CustomerWriteSchema = registry.register(
  "CustomerWrite",
  z.object({
    name: z.string().min(1),
    contact_person: z.string().optional(),
    phone: z.string().optional(),
    address: z.string().optional(),
  }).openapi("CustomerWrite"),
);
export type CustomerWriteInput = z.infer<typeof CustomerWriteSchema>;

export const CustomerListQuerySchema = z.object({
  name: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  per_page: z.coerce.number().int().min(1).max(100).default(20),
});
