import { requireApiUser } from "@/lib/auth";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { companySettingsSchema } from "@/lib/validation";

export async function GET() {
  const authUser = await requireApiUser();
  if (!authUser) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  try {
    const settings =
      (await prisma.companySettings.findUnique({ where: { id: "default" } })) ??
      (await prisma.companySettings.create({ data: { id: "default" } }));
    return NextResponse.json(settings);
  } catch (error) {
    console.error("GET /api/settings error:", error);
    return NextResponse.json({ error: "Failed to load settings" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  const authUser = await requireApiUser();
  if (!authUser) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  try {
    const body = await req.json();
    const parsed = companySettingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const updated = await prisma.companySettings.upsert({
      where: { id: "default" },
      update: parsed.data,
      create: { id: "default", ...parsed.data },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("PUT /api/settings error:", error);
    return NextResponse.json({ error: "Failed to save settings" }, { status: 500 });
  }
}
