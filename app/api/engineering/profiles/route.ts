import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth";
export async function GET(req: NextRequest) {
  const auth = await requireApiSession(req);
  if (auth.response) return auth.response;
  const profiles = await prisma.engineeringDesignProfile.findMany({ where: { status: "PUBLISHED" }, orderBy: [{ greenhouseType: "asc" }, { profileCode: "asc" }, { version: "desc" }] });
  return NextResponse.json(profiles);
}
export async function POST(req: NextRequest) {
  const auth = await requireApiSession(req, ["OWNER"]);
  if (auth.response) return auth.response;
  const body = await req.json().catch(() => null);
  if (!body || !body.profileCode || !body.version || !body.name || !body.greenhouseType || !body.configuration || !body.calculationRules || !body.sourceReferences) return NextResponse.json({ error: "Profile code, version, name, greenhouse type, configuration, calculation rules and source references are required" }, { status: 400 });
  const profile = await prisma.engineeringDesignProfile.create({ data: { profileCode: String(body.profileCode), version: String(body.version), name: String(body.name), greenhouseType: String(body.greenhouseType), description: body.description ? String(body.description) : null, configurationJson: JSON.stringify(body.configuration), calculationRulesJson: JSON.stringify(body.calculationRules), sourceReferencesJson: JSON.stringify(body.sourceReferences), status: "DRAFT", createdBy: auth.session!.username } });
  return NextResponse.json(profile, { status: 201 });
}
