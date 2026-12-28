import { NextRequest, NextResponse } from "next/server";
import {
  buildGreenhouseVisualPrompt,
  generateParametricArchitecturalRenderSvg,
  type VisualSpecInput,
  type VisualViewType,
} from "@/lib/ai-visuals";
import { computeStructuralGeometry } from "@/lib/calculator";
import { getMasterCatalog, orderRecordToCalculationInput } from "@/lib/master-data";
import { prisma } from "@/lib/prisma";
import type { RoofShape } from "@/lib/types";

async function tryGeminiImagen(prompt: string): Promise<string | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-generate-002:predict?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        instances: [{ prompt }],
        parameters: { sampleCount: 1, aspectRatio: "16:9" },
      }),
    });

    if (!res.ok) {
      console.warn("Gemini Imagen API returned non-OK:", res.status);
      return null;
    }

    const json = await res.json();
    const b64 = json?.predictions?.[0]?.bytesBase64Encoded;
    if (b64) {
      return `data:image/png;base64,${b64}`;
    }
    return null;
  } catch (err) {
    console.warn("Gemini Imagen generation failed, using fallback:", err);
    return null;
  }
}

async function tryOpenAiImages(prompt: string): Promise<string | null> {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) return null;

  try {
    const res = await fetch("https://api.openai.com/v1/images/generations", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-image-1",
        prompt,
        size: "1536x1024",
      }),
    });

    if (!res.ok) {
      console.warn("OpenAI Images API returned non-OK:", res.status);
      return null;
    }

    const json = await res.json();
    const b64 = json?.data?.[0]?.b64_json;
    const url = json?.data?.[0]?.url;
    if (b64) return `data:image/png;base64,${b64}`;
    if (url) return url;
    return null;
  } catch (err) {
    console.warn("OpenAI image generation failed, using fallback:", err);
    return null;
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const orderId = String(body.orderId || "").trim();
    const viewType: VisualViewType =
      body.viewType === "interior-drip" || body.viewType === "aerial-site"
        ? body.viewType
        : "exterior-cutaway";

    if (!orderId) {
      return NextResponse.json({ error: "orderId is required" }, { status: 400 });
    }

    // Support stateless / local browser workspace mode without DB lookup
    if (body.stateless && body.orderSpec) {
      const spec: VisualSpecInput = {
        ...body.orderSpec,
        viewType,
      };
      const prompt = body.customPrompt?.trim()
        ? String(body.customPrompt).trim()
        : buildGreenhouseVisualPrompt(spec);

      let imageUrl: string | null = await tryGeminiImagen(prompt);
      let provider = "architectural-fallback";
      if (imageUrl) {
        provider = "gemini-imagen";
      } else {
        imageUrl = await tryOpenAiImages(prompt);
        if (imageUrl) {
          provider = "openai-images";
        } else {
          imageUrl = generateParametricArchitecturalRenderSvg(spec);
          provider = "architectural-fallback";
        }
      }

      return NextResponse.json(
        {
          visual: {
            id: `local-vis-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            orderId,
            prompt,
            imageUrl,
            provider,
            viewType,
            isSelected: true,
            createdAt: new Date().toISOString(),
          },
          usedFallback: provider === "architectural-fallback",
        },
        { status: 201 }
      );
    }

    const order = await prisma.greenhouseOrder.findUnique({
      where: { id: orderId },
      include: { visuals: true },
    });
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const catalog = await getMasterCatalog();
    const calcInput = orderRecordToCalculationInput(order);
    const geometry = computeStructuralGeometry(calcInput);

    const polymer = catalog.polymers.find((p) => p.id === order.polymerId);
    const mesh = catalog.meshes.find((m) => m.id === order.meshId);

    const spec: VisualSpecInput = {
      quoteNumber: order.quoteNumber,
      clientName: order.clientName,
      clientDistrict: order.clientDistrict,
      fieldType: order.fieldType,
      lengthM: order.lengthM,
      widthM: order.widthM,
      areaSqm: order.areaSqm,
      gutterHeightM: order.gutterHeightM,
      ridgeHeightM: order.ridgeHeightM,
      roofShape: order.roofShape as RoofShape,
      columnSpacingM: geometry.effectiveBaySpacingM,
      numBaysLength: geometry.numBaysLength,
      numSpansWidth: geometry.numSpansWidth,
      pipeMaterialType: order.pipeMaterialType,
      polymerName: polymer?.name ?? "200 Micron UV Polymer Film",
      meshName: mesh?.name ?? "40-Mesh Insect Net",
      includeDrip: order.includeDrip,
      numDripBeds: geometry.numDripBeds,
      dripLinesPerBed: order.dripLinesPerBed,
      viewType,
    };

    const prompt = body.customPrompt?.trim()
      ? String(body.customPrompt).trim()
      : buildGreenhouseVisualPrompt(spec);

    let imageUrl: string | null = null;
    let provider = "architectural-fallback";

    // Attempt Gemini Imagen first, then OpenAI Images, then clean architectural SVG fallback
    imageUrl = await tryGeminiImagen(prompt);
    if (imageUrl) {
      provider = "gemini-imagen";
    } else {
      imageUrl = await tryOpenAiImages(prompt);
      if (imageUrl) {
        provider = "openai-images";
      } else {
        imageUrl = generateParametricArchitecturalRenderSvg(spec);
        provider = "architectural-fallback";
      }
    }

    const isFirstVisual = order.visuals.length === 0;
    const saved = await prisma.orderVisual.create({
      data: {
        orderId: order.id,
        prompt,
        imageUrl,
        provider,
        viewType,
        isSelected: isFirstVisual,
      },
    });

    if (isFirstVisual) {
      await prisma.greenhouseOrder.update({
        where: { id: order.id },
        data: { selectedVisualId: saved.id },
      });
    }

    return NextResponse.json(
      {
        visual: saved,
        usedFallback: provider === "architectural-fallback",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/generate-visual error:", error);
    return NextResponse.json(
      { error: "Failed to generate greenhouse visual" },
      { status: 500 }
    );
  }
}
