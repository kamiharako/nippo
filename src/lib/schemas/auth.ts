import { z } from "@/lib/zod";
import { registry } from "@/lib/openapi/registry";

// docs/api-specification.md §2 認証API
export const LoginRequestSchema = registry.register(
  "LoginRequest",
  z.object({
    email: z.string().email(),
    password: z.string().min(1),
  }).openapi("LoginRequest"),
);
export type LoginRequest = z.infer<typeof LoginRequestSchema>;

export const AuthUserSchema = registry.register(
  "AuthUser",
  z.object({
    id: z.number().int(),
    name: z.string(),
    email: z.string().email(),
    manager_id: z.number().int().nullable(),
    is_manager: z.boolean(),
  }).openapi("AuthUser"),
);
