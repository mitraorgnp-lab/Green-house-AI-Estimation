import { requireApiUser } from "@/lib/auth";
import { NextResponse } from "next/server";
import { getMasterCatalog } from "@/lib/master-data";

export async function GET() {
  const authUser = await requireApiUser();
  if (!authUser) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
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
