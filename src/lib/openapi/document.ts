import { OpenApiGeneratorV3 } from "@asteasolutions/zod-to-openapi";
import { registry } from "@/lib/openapi/registry";
import "@/lib/openapi/paths";

export function generateOpenApiDocument() {
  const generator = new OpenApiGeneratorV3(registry.definitions);

  return generator.generateDocument({
    openapi: "3.0.3",
    info: {
      title: "営業日報システム API",
      version: "0.1.0",
      description: "docs/api-specification.md に基づくOpenAPI定義",
    },
    servers: [{ url: "/" }],
  });
}
