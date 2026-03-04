import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { getArticleById } from "@/lib/articles";
import { isGeminiConfigured } from "@/lib/gemini";

const TEXT_MODEL = "gemini-2.0-flash";

interface ChatRequest {
  message: string;
  articleId: string;
  designState: {
    textPosition: string;
    overlayOpacity: number;
    showLogo: boolean;
    showSummary: boolean;
    hasBackground: boolean;
  };
  history: { role: "user" | "assistant"; content: string }[];
}

const SYSTEM_PROMPT = `You are a helpful design assistant for the ABTC Content Platform. You help users refine social media image designs for American Battery Technology Company articles.

The AI designer creates original background images based on article content and ABTC's brand (navy, teal, sage green, professional, tech-forward). Each generation is unique — the AI acts as a creative director who studies ABTC's visual language and designs fresh compositions.

You can perform TWO types of actions:

1. **set_design** - Change layout parameters. Available changes:
   - textPosition: "bottom-left" | "center" | "top-left"
   - overlayOpacity: number between 0 and 1
   - showLogo: true | false
   - showSummary: true | false

2. **generate** - Generate a new AI background image with a custom creative direction. Provide a detailed description of what the background should look like. The prompt should NOT include text or logos — it's only for the background image behind the text overlay.

IMPORTANT RULES:
- Always respond with valid JSON in this exact format:
{
  "reply": "Your friendly response to the user",
  "actions": [
    { "type": "set_design", "changes": { ... } }
  ]
}
or for generation:
{
  "reply": "Your friendly response to the user",
  "actions": [
    { "type": "generate", "prompt": "Detailed creative direction..." }
  ]
}
or with no actions:
{
  "reply": "Your response"
}

- Keep replies concise (1-2 sentences).
- For generation prompts, always include: "Do NOT include any text, words, letters, numbers, logos, or watermarks. 1200x630 pixels."
- The generation prompt should describe original compositions inspired by ABTC's brand, not replicas of existing designs.
- If the user asks something unrelated to design, politely redirect.`;

export async function POST(request: NextRequest) {
  if (!isGeminiConfigured()) {
    return NextResponse.json(
      { error: "API key not configured" },
      { status: 503 },
    );
  }

  let body: ChatRequest;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { message, articleId, designState, history } = body;
  if (!message || !articleId) {
    return NextResponse.json(
      { error: "message and articleId are required" },
      { status: 400 },
    );
  }

  const article = await getArticleById(articleId);
  if (!article) {
    return NextResponse.json({ error: "Article not found" }, { status: 404 });
  }

  const client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

  const contextMessage = [
    `Current article: "${article.title}"`,
    `Categories: ${article.contentCategories.join(", ")}`,
    `Current design: position=${designState.textPosition}, opacity=${designState.overlayOpacity}, logo=${designState.showLogo}, summary=${designState.showSummary}, hasBackground=${designState.hasBackground}`,
  ].join("\n");

  const contents = [
    { role: "user" as const, parts: [{ text: SYSTEM_PROMPT }] },
    {
      role: "model" as const,
      parts: [
        {
          text: JSON.stringify({
            reply:
              "I'm ready to help you design your ABTC social media image. What would you like to change?",
          }),
        },
      ],
    },
    { role: "user" as const, parts: [{ text: `Context:\n${contextMessage}` }] },
    {
      role: "model" as const,
      parts: [
        {
          text: JSON.stringify({
            reply: "Got it, I can see your current design settings. How can I help?",
          }),
        },
      ],
    },
    ...history.flatMap((msg) => [
      {
        role: (msg.role === "user" ? "user" : "model") as "user" | "model",
        parts: [{ text: msg.role === "user" ? msg.content : JSON.stringify({ reply: msg.content }) }],
      },
    ]),
    { role: "user" as const, parts: [{ text: message }] },
  ];

  try {
    const response = await client.models.generateContent({
      model: TEXT_MODEL,
      contents,
    });

    const text = response.text ?? "";

    let parsed: {
      reply: string;
      actions?: { type: string; changes?: Record<string, unknown>; prompt?: string }[];
    };
    try {
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : { reply: text };
    } catch {
      parsed = { reply: text.replace(/```json\n?|\n?```/g, "").trim() };
    }

    return NextResponse.json({
      reply: parsed.reply || "I've updated your design.",
      actions: parsed.actions,
    });
  } catch (err) {
    console.error("[chat] Error:", err);
    return NextResponse.json(
      {
        reply: "Sorry, I encountered an error. Please try again.",
        actions: undefined,
      },
      { status: 200 },
    );
  }
}
