import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { generateOpenApiDocument } from "@/lib/openapi/document";

const outPath = resolve(process.cwd(), "public/openapi.json");
mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, JSON.stringify(generateOpenApiDocument(), null, 2) + "\n");

console.log(`OpenAPI document written to ${outPath}`);
