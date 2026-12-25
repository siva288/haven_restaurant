import type { NextRequest } from "next/server";
import {
  handleCreateEntity,
  handleListEntities,
} from "@/lib/named-entity-api";

const TABLE_CONFIG = {
  table: "restaurant_tables",
  label: "Table",
  pluralKey: "tables",
  singularKey: "table",
} as const;

export async function GET(request: NextRequest) {
  return handleListEntities(request, TABLE_CONFIG);
}

export async function POST(request: NextRequest) {
  return handleCreateEntity(request, TABLE_CONFIG);
}
