import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { isGeminiConfigured } from "@/lib/gemini";

const IMAGE_MODEL = "gemini-2.0-flash-exp-image-generation";

function parseDataUrl(dataUrl: string): { base64: string; mimeType: string } | null {
  const match = dataUrl.match(/^data:(image\/(png|jpeg|jpg|webp));base64,(.+)$/);
  if (!match) return null;
  return { mimeType: match[1], base64: match[3] };
}

export async function POST(request: NextRequest) {
  if (!isGeminiConfigured()) {
    return NextResponse.json(
      { error: "GEMINI_API_KEY not configured" },
      { status: 503 },
    );
  }

  let body: { imageDataUrl?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { imageDataUrl } = body;
  if (!imageDataUrl) {
    return NextResponse.json({ error: "imageDataUrl is required" }, { status: 400 });
  }

  const parsed = parseDataUrl(imageDataUrl);
  if (!parsed) {
    return NextResponse.json({ error: "Invalid data URL format" }, { status: 400 });
  }

  try {
    const client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

    const response = await client.models.generateContent({
      model: IMAGE_MODEL,
      contents: [
        {
          role: "user",
          parts: [
            {
              inlineData: {
                mimeType: parsed.mimeType,
                data: parsed.base64,
              },
            },
            {
              text: [
                "Enhance and upscale this image to improve its quality and sharpness.",
                "Make it look more crisp, professional, and high-resolution.",
                "Preserve the original composition, colors, and content exactly.",
                "Do NOT add any text, logos, watermarks, or new elements.",
                "Do NOT change the subject matter or layout.",
                "Simply enhance the visual quality, sharpness, and clarity.",
              ].join(" "),
            },
          ],
        },
      ],
      config: {
        responseModalities: ["TEXT", "IMAGE"],
      },
    });

    const parts = response.candidates?.[0]?.content?.parts ?? [];
    for (const part of parts) {
      if (part.inlineData?.data && part.inlineData.mimeType?.startsWith("image/")) {
        return NextResponse.json({
          imageDataUrl: `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`,
        });
      }
    }

    return NextResponse.json(
      { error: "AI did not return an enhanced image. Please try again." },
      { status: 500 },
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Upscale failed";
    console.error("[edit/upscale] Error:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
