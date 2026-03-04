import { NextResponse } from "next/server";
import { isGeminiConfigured } from "@/lib/gemini";

export async function GET() {
  return NextResponse.json({ configured: isGeminiConfigured() });
}
