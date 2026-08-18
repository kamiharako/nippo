import { z } from "@/lib/zod";
import { registry } from "@/lib/openapi/registry";

// docs/api-specification.md §3 営業マスタAPI
export const SalesRepSchema = registry.register(
  "SalesRep",
  z.object({
    id: z.number().int(),
    name: z.string(),
    email: z.string().email(),
    manager_id: z.number().int().nullable(),
    manager_name: z.string().nullable().optional(),
  }).openapi("SalesRep"),
);
export type SalesRepDto = z.infer<typeof SalesRepSchema>;

export const SalesRepCreateSchema = registry.register(
  "SalesRepCreate",
  z.object({
    name: z.string().min(1),
    email: z.string().email(),
    password: z.string().min(8),
    manager_id: z.number().int().positive().nullable().optional(),
  }).openapi("SalesRepCreate"),
);
export type SalesRepCreateInput = z.infer<typeof SalesRepCreateSchema>;

export const SalesRepUpdateSchema = registry.register(
  "SalesRepUpdate",
  z.object({
    name: z.string().min(1),
    email: z.string().email(),
    password: z.string().min(8).nullable().optional(),
    manager_id: z.number().int().positive().nullable().optional(),
  }).openapi("SalesRepUpdate"),
);
export type SalesRepUpdateInput = z.infer<typeof SalesRepUpdateSchema>;

export const SalesRepListQuerySchema = z.object({
  name: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  per_page: z.coerce.number().int().min(1).max(100).default(20),
});
