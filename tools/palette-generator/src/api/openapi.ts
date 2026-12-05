// openapi.json, built from the operations table and its Zod schemas.
import { z } from "zod";
import { GENERATOR_VERSION } from "../palettes/index.ts";
import { OPERATIONS, type Operation } from "./operations.ts";
import { apiError } from "./wire.ts";

type JsonSchema = Record<string, unknown>;

const schemaOf = (schema: z.ZodType, io: "input" | "output"): JsonSchema => {
  const { $schema: _, ...rest } = z.toJSONSchema(schema, { io, unrepresentable: "any" });
  return rest;
};

const errorResponse = (description: string) => ({ description, content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } });

function queryParameters(op: Operation): JsonSchema[] {
  if (op.query !== "fields") {
    return [{ name: op.query.json, in: "query", required: false, description: "The same JSON a POST body takes, URL-encoded.", schema: { type: "string" } }];
  }
  const input = schemaOf(op.input, "input");
  const properties = (input["properties"] ?? {}) as Record<string, JsonSchema>;
  const required = (input["required"] ?? []) as string[];
  return Object.entries(properties).map(([name, schema]) => ({ name, in: "query", required: required.includes(name), schema }));
}

function pathItem(op: Operation): JsonSchema {
  const responses = {
    "200": { description: op.title, content: { "application/json": { schema: schemaOf(op.output, "output") } } },
    "400": errorResponse("Malformed request: the body is not JSON or doesn't match the schema."),
    "422": errorResponse("A well-formed request the generator can't use, such as a reference to an unknown palette."),
  };
  const common = { summary: op.title, description: op.description, tags: ["palettes"] };
  return {
    get: { ...common, operationId: `${op.name}Get`, parameters: queryParameters(op), responses },
    post: {
      ...common,
      operationId: op.name,
      requestBody: { required: false, content: { "application/json": { schema: schemaOf(op.input, "input") } } },
      responses,
    },
  };
}

/** The OpenAPI 3.1 document for the API served below `serverUrl` (the tool's root, ending in "/"). */
export function buildOpenApi(serverUrl: string): JsonSchema {
  return {
    openapi: "3.1.0",
    info: {
      title: "Palette generator",
      version: GENERATOR_VERSION,
      description:
        "Deterministic tonal palettes in HCT for the Self design system, from a few source colors, checked for contrast, separation, distinguishability and meaning in light and dark mode. Every operation takes GET with query parameters or POST with a JSON body. The same operations are MCP tools at mcp (Streamable HTTP).",
    },
    servers: [{ url: serverUrl.replace(/\/$/, "") }],
    paths: Object.fromEntries(OPERATIONS.map((op) => [`/api/${op.path}`, pathItem(op)])),
    components: { schemas: { Error: schemaOf(apiError, "output") } },
  };
}
