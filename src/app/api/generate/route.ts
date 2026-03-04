import { NextRequest, NextResponse } from "next/server";
import { getArticleById } from "@/lib/articles";
import {
  generateBackgroundImage,
  isGeminiConfigured,
} from "@/lib/gemini";

export async function POST(request: NextRequest) {
  if (!isGeminiConfigured()) {
    return NextResponse.json(
      {
        error: "API key not configured",
        message:
          "Set GEMINI_API_KEY in .env.local to enable AI image generation.",
      },
      { status: 503 },
    );
  }

  let body: { articleId?: string; customPrompt?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body" },
      { status: 400 },
    );
  }

  const { articleId, customPrompt } = body;

  if (!articleId || typeof articleId !== "string") {
    return NextResponse.json(
      { error: "articleId is required" },
      { status: 400 },
    );
  }

  const article = await getArticleById(articleId);
  if (!article) {
    return NextResponse.json(
      { error: "Article not found" },
      { status: 404 },
    );
  }

  try {
    const result = await generateBackgroundImage(article, customPrompt);

    return NextResponse.json({
      imageDataUrl: `data:${result.mimeType};base64,${result.imageBase64}`,
      mimeType: result.mimeType,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Image generation failed";
    console.error("[generate] Error:", message);

    return NextResponse.json(
      { error: "Generation failed", message },
      { status: 500 },
    );
  }
}
