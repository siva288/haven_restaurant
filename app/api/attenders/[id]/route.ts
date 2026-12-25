import type { NextRequest } from "next/server";
import {
  handleDeleteEntity,
  handleUpdateEntity,
} from "@/lib/named-entity-api";

const ATTENDER_CONFIG = {
  table: "restaurant_attenders",
  label: "Attender",
  pluralKey: "attenders",
  singularKey: "attender",
} as const;

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return handleUpdateEntity(request, id, ATTENDER_CONFIG);
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return handleDeleteEntity(request, id, ATTENDER_CONFIG);
}
