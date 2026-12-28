import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  accessoryMasterSchema,
  dripMasterSchema,
  meshMasterSchema,
  pipeMasterSchema,
  polymerMasterSchema,
  sensorMasterSchema,
} from "@/lib/validation";
import { requireApiSession } from "@/lib/auth";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ entity: string }> }
 ) {
  const auth = await requireApiSession(req, ["OWNER"]);
  if (auth.response) return auth.response;
  try {
    const { entity } = await context.params;
    const body = await req.json();

    switch (entity) {
      case "pipes": {
        const parsed = pipeMasterSchema.safeParse(body);
        if (!parsed.success) {
          return NextResponse.json(
            { error: "Validation failed", details: parsed.error.flatten() },
            { status: 400 }
          );
        }
        const created = await prisma.pipeMaster.create({ data: parsed.data });
        return NextResponse.json(created, { status: 201 });
      }
      case "polymers": {
        const parsed = polymerMasterSchema.safeParse(body);
        if (!parsed.success) {
          return NextResponse.json(
            { error: "Validation failed", details: parsed.error.flatten() },
            { status: 400 }
          );
        }
        const created = await prisma.polymerMaster.create({ data: parsed.data });
        return NextResponse.json(created, { status: 201 });
      }
      case "meshes": {
        const parsed = meshMasterSchema.safeParse(body);
        if (!parsed.success) {
          return NextResponse.json(
            { error: "Validation failed", details: parsed.error.flatten() },
            { status: 400 }
          );
        }
        const created = await prisma.meshMaster.create({ data: parsed.data });
        return NextResponse.json(created, { status: 201 });
      }
      case "accessories": {
        const parsed = accessoryMasterSchema.safeParse(body);
        if (!parsed.success) {
          return NextResponse.json(
            { error: "Validation failed", details: parsed.error.flatten() },
            { status: 400 }
          );
        }
        const created = await prisma.accessoryMaster.create({ data: parsed.data });
        return NextResponse.json(created, { status: 201 });
      }
      case "drips": {
        const parsed = dripMasterSchema.safeParse(body);
        if (!parsed.success) {
          return NextResponse.json(
            { error: "Validation failed", details: parsed.error.flatten() },
            { status: 400 }
          );
        }
        const created = await prisma.dripMaster.create({ data: parsed.data });
        return NextResponse.json(created, { status: 201 });
      }
      case "sensors": {
        const parsed = sensorMasterSchema.safeParse(body);
        if (!parsed.success) {
          return NextResponse.json(
            { error: "Validation failed", details: parsed.error.flatten() },
            { status: 400 }
          );
        }
        const created = await prisma.sensorMaster.create({ data: parsed.data });
        return NextResponse.json(created, { status: 201 });
      }
      default:
        return NextResponse.json({ error: `Unknown entity: ${entity}` }, { status: 404 });
    }
  } catch (error: unknown) {
    console.error("POST /api/master-data/[entity] error:", error);
    const message =
      error instanceof Error && error.message.includes("Unique constraint")
        ? "An item with that unique code already exists."
        : "Failed to create master item";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
