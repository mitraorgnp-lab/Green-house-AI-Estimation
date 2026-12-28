import { NextResponse } from "next/server";
import { DEFAULT_AGENT_CATALOG } from "@/lib/default-agent-catalog";
import { getMasterCatalog } from "@/lib/master-data";

export async function GET() {
  try {
    const catalog = await getMasterCatalog();
    return NextResponse.json(catalog);
  } catch (error) {
    console.warn("GET /api/master-data falling back to default catalog:", error);
    return NextResponse.json(DEFAULT_AGENT_CATALOG);
  }
}
