import type { NextRequest } from "next/server";
import {
  handleDeleteEntity,
  handleUpdateEntity,
} from "@/lib/named-entity-api";

const TABLE_CONFIG = {
  table: "restaurant_tables",
  label: "Table",
  pluralKey: "tables",
  singularKey: "table",
} as const;

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return handleUpdateEntity(request, id, TABLE_CONFIG);
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return handleDeleteEntity(request, id, TABLE_CONFIG);
}
