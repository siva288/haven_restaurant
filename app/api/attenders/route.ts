import type { NextRequest } from "next/server";
import {
  handleCreateEntity,
  handleListEntities,
} from "@/lib/named-entity-api";

const ATTENDER_CONFIG = {
  table: "restaurant_attenders",
  label: "Attender",
  pluralKey: "attenders",
  singularKey: "attender",
} as const;

export async function GET(request: NextRequest) {
  return handleListEntities(request, ATTENDER_CONFIG);
}

export async function POST(request: NextRequest) {
  return handleCreateEntity(request, ATTENDER_CONFIG);
}
