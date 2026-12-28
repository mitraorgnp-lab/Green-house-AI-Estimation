import { NextResponse } from "next/server";
import { getMasterCatalog } from "@/lib/master-data";
import { requireApiSession } from "@/lib/auth";
import { NextRequest } from "next/server";

export async function GET() {
  try {
    const catalog = await getMasterCatalog();
    return NextResponse.json(catalog);
  } catch (error) {
    console.error("GET /api/master-data error:", error);
    return NextResponse.json(
      { error: "Failed to load master catalog" },
      { status: 500 }
    );
  }
}
