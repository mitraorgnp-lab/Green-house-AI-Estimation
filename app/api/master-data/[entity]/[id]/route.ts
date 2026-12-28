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

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ entity: string; id: string }> }
 ) {
  const auth = await requireApiSession(req, ["OWNER"]);
  if (auth.response) return auth.response;
  try {
    const { entity, id } = await context.params;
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
        const updated = await prisma.pipeMaster.update({
          where: { id },
          data: parsed.data,
        });
        return NextResponse.json(updated);
      }
      case "polymers": {
        const parsed = polymerMasterSchema.safeParse(body);
        if (!parsed.success) {
          return NextResponse.json(
            { error: "Validation failed", details: parsed.error.flatten() },
            { status: 400 }
          );
        }
        const updated = await prisma.polymerMaster.update({
          where: { id },
          data: parsed.data,
        });
        return NextResponse.json(updated);
      }
      case "meshes": {
        const parsed = meshMasterSchema.safeParse(body);
        if (!parsed.success) {
          return NextResponse.json(
            { error: "Validation failed", details: parsed.error.flatten() },
            { status: 400 }
          );
        }
        const updated = await prisma.meshMaster.update({
          where: { id },
          data: parsed.data,
        });
        return NextResponse.json(updated);
      }
      case "accessories": {
        const parsed = accessoryMasterSchema.safeParse(body);
        if (!parsed.success) {
          return NextResponse.json(
            { error: "Validation failed", details: parsed.error.flatten() },
            { status: 400 }
          );
        }
        const updated = await prisma.accessoryMaster.update({
          where: { id },
          data: parsed.data,
        });
        return NextResponse.json(updated);
      }
      case "drips": {
        const parsed = dripMasterSchema.safeParse(body);
        if (!parsed.success) {
          return NextResponse.json(
            { error: "Validation failed", details: parsed.error.flatten() },
            { status: 400 }
          );
        }
        const updated = await prisma.dripMaster.update({
          where: { id },
          data: parsed.data,
        });
        return NextResponse.json(updated);
      }
      case "sensors": {
        const parsed = sensorMasterSchema.safeParse(body);
        if (!parsed.success) {
          return NextResponse.json(
            { error: "Validation failed", details: parsed.error.flatten() },
            { status: 400 }
          );
        }
        const updated = await prisma.sensorMaster.update({
          where: { id },
          data: parsed.data,
        });
        return NextResponse.json(updated);
      }
      default:
        return NextResponse.json({ error: `Unknown entity: ${entity}` }, { status: 404 });
    }
  } catch (error) {
    console.error("PUT /api/master-data/[entity]/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update master item" },
      { status: 400 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ entity: string; id: string }> }
) {
  const auth = await requireApiSession(req, ["OWNER"]);
  if (auth.response) return auth.response;
  try {
    const { entity, id } = await context.params;

    switch (entity) {
      case "pipes":
        await prisma.pipeMaster.delete({ where: { id } });
        break;
      case "polymers":
        await prisma.polymerMaster.delete({ where: { id } });
        break;
      case "meshes":
        await prisma.meshMaster.delete({ where: { id } });
        break;
      case "accessories":
        await prisma.accessoryMaster.delete({ where: { id } });
        break;
      case "drips":
        await prisma.dripMaster.delete({ where: { id } });
        break;
      case "sensors":
        await prisma.sensorMaster.delete({ where: { id } });
        break;
      default:
        return NextResponse.json({ error: `Unknown entity: ${entity}` }, { status: 404 });
    }

    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("DELETE /api/master-data/[entity]/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to delete master item" },
      { status: 400 }
    );
  }
}
