import { GoogleGenAI } from "@google/genai";
import type { Article } from "./types";

const IMAGE_MODEL = "gemini-2.0-flash-exp-image-generation";

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not set. Add it to .env.local to enable AI image generation.",
    );
  }
  return new GoogleGenAI({ apiKey });
}

const DESIGN_BRIEF = `
You are an expert graphic designer and art director for American Battery Technology Company (ABTC), a publicly traded US company focused on lithium-ion battery recycling, primary lithium resource development, and battery metals manufacturing.

Your job is to design ORIGINAL, visually striking social media background images. You draw inspiration from the brand's established visual language (described below) but you NEVER copy or replicate existing designs. Every image you create must be a fresh, unique composition.

## Brand Visual Language (for inspiration — do NOT replicate these literally)

The ABTC brand uses several visual motifs across their materials:
- Deep navy-to-teal color gradients (#0f2027 → #203a43 → #2c5364) as atmospheric backgrounds
- Technical/blueprint aesthetics with faint grid lines, measurement markers, and engineering schematic details
- Split-layout compositions pairing warm earthy tones (beige, cream, sand) with deep navy
- Laboratory imagery: test tubes, petri dishes with colorful mineral powders (white, pink/magenta, teal), chemistry glassware
- Topographic contour lines and wave patterns as subtle texture elements
- Minimalist geometric shapes (circles, half-circles, rectangles, trapezoids) as decorative accents in teal
- Desert/geological landscapes evoking Nevada mining operations
- Circuit-board-inspired angular line patterns
- Colorful recovered mineral powder piles (white, pink, teal) representing battery recycling output
- The shield/battery logo mark used as a faint watermark element

## Core Brand Palette
- Primary: dark navy (#0f2027 to #1a2744), teal (#3d7a8a to #2c5364)
- Accent: sage green (#6b8f5e), warm cream/beige, coral/pink (#d4737a)
- Neutral: white, light gray
- The palette should feel corporate, clean, and tech-forward

## Design Philosophy
- Minimalist and uncluttered — leave breathing room
- Professional enough for a publicly traded company's social media
- Industrial elegance — the intersection of technology and natural resources
- Each design should feel intentionally crafted, not templated
`.trim();

function buildPrompt(article: Article, customPrompt?: string): string {
  const topicContext = extractTopicContext(article);
  const designDirection = generateDesignDirection(article);

  if (customPrompt) {
    return [
      DESIGN_BRIEF,
      "",
      `Create a 1200×630 pixel social media background image.`,
      "",
      `ARTICLE CONTEXT: ${topicContext}`,
      "",
      `CUSTOM DIRECTION: ${customPrompt}`,
      "",
      `CONSTRAINTS:`,
      `- Do NOT include any text, words, letters, numbers, logos, or watermarks.`,
      `- The image must work as a background behind white text overlay.`,
      `- Keep the lower-left quadrant relatively open/dark for text placement.`,
      `- Professional quality suitable for corporate social media.`,
    ].join("\n");
  }

  return [
    DESIGN_BRIEF,
    "",
    `Create a 1200×630 pixel social media background image.`,
    "",
    `ARTICLE CONTEXT: ${topicContext}`,
    "",
    `CREATIVE DIRECTION: ${designDirection}`,
    "",
    `IMPORTANT — BE ORIGINAL:`,
    `- Design a completely NEW composition. Do not replicate any specific reference design.`,
    `- Combine brand elements in unexpected ways — mix motifs, try new color balances, experiment with depth and texture.`,
    `- Think like a creative director presenting a fresh concept for this specific article.`,
    "",
    `CONSTRAINTS:`,
    `- Do NOT include any text, words, letters, numbers, logos, or watermarks in the image.`,
    `- The image must work as a background behind white text overlay.`,
    `- Keep the lower-left quadrant relatively open/dark for text placement.`,
    `- Professional quality suitable for corporate social media.`,
    `- Avoid clutter — maintain visual hierarchy and breathing room.`,
  ].join("\n");
}

function extractTopicContext(article: Article): string {
  const parts: string[] = [];
  parts.push(`Article: "${article.title}".`);
  if (article.summary) parts.push(`Summary: ${article.summary}`);
  parts.push(`Categories: ${article.contentCategories.join(", ")}.`);
  return parts.join(" ");
}

function generateDesignDirection(article: Article): string {
  const title = article.title.toLowerCase();
  const categories = article.contentCategories.map((c) => c.toLowerCase());

  if (title.includes("recycl") || categories.some((c) => c.includes("recycl"))) {
    return pickRandom([
      "Create an atmospheric composition evoking the transformation of waste into valuable materials. Use deep teals transitioning to warm metallics, with abstract circular forms suggesting a closed-loop process. Perhaps incorporate subtle powder-like particle textures.",
      "Design a composition that contrasts raw, organic mineral textures against clean geometric shapes. Use the navy-to-teal palette with hints of pink and white — evoking the colorful recovered materials from battery recycling.",
      "Build a layered depth composition with translucent teal overlapping forms against a dark navy base, suggesting industrial processes and material transformation. Add subtle grid textures for a technical feel.",
    ]);
  }

  if (title.includes("lithium") || title.includes("tonopah") || title.includes("mining") || title.includes("resource")) {
    return pickRandom([
      "Create a landscape-inspired composition with warm desert tones (sand, cream, amber) in the upper portion transitioning to deep navy blue below, evoking desert geology and mineral extraction. Add subtle topographic contour lines as texture.",
      "Design an abstract geological cross-section — layers of warm earth tones and cool teals suggesting underground mineral deposits. Use organic flowing lines contrasted with precise geometric measurement elements.",
      "Build a composition with an expansive, atmospheric feel — warm golden horizon tones fading into deep navy, with faint topographic map lines and angular geometric accents suggesting surveying and exploration.",
    ]);
  }

  if (title.includes("partner") || title.includes("agreement") || title.includes("collaborat")) {
    return pickRandom([
      "Create an interconnected geometric composition — overlapping shapes and lines in navy and teal suggesting partnership and collaboration. Use a clean, modern aesthetic with generous negative space.",
      "Design an abstract composition with two complementary elements merging or interacting — perhaps warm and cool color zones meeting with elegant curves, symbolizing partnership.",
      "Build a professional composition with connecting linear elements and nodes against a gradient backdrop, suggesting networks and strategic alignment. Keep it minimal and corporate.",
    ]);
  }

  if (title.includes("grant") || title.includes("fund") || title.includes("award") || title.includes("milestone")) {
    return pickRandom([
      "Create an upward-reaching composition with ascending geometric forms or gradients, evoking growth and achievement. Use the brand's teal and navy with bright accent highlights.",
      "Design a celebratory yet professional composition — perhaps radiating geometric patterns or expanding concentric shapes in the brand palette, suggesting expansion and recognition.",
      "Build a composition with a bright focal point or accent element against a dark, sophisticated backdrop, suggesting a spotlight or achievement moment.",
    ]);
  }

  if (title.includes("event") || title.includes("conference") || title.includes("summit") || title.includes("presentation")) {
    return pickRandom([
      "Create a polished, presentation-ready composition — clean geometric lines, subtle stage-light-inspired gradients in navy and teal, with an executive feel appropriate for industry events.",
      "Design an atmospheric composition with deep navy gradients and angular accent lines suggesting a modern conference stage or presentation environment. Add subtle texture for depth.",
      "Build a composition with interconnecting linear elements and subtle light effects against a dark backdrop, evoking a professional industry gathering.",
    ]);
  }

  return pickRandom([
    "Create a sophisticated abstract composition using the brand palette (navy, teal, sage accents). Combine organic flowing lines with precise geometric elements — maybe topographic patterns meeting circuit-board-like angular lines.",
    "Design a deep atmospheric gradient composition from navy to teal with layered geometric shapes at varying opacities. Add textural elements like faint grid lines or contour patterns for visual interest.",
    "Build a clean, modern composition that balances warm and cool tones — perhaps a subtle split with cream/beige elements against deep navy, connected by teal accents and minimal geometric forms.",
    "Create an industrial-elegant composition with layered translucent forms in the brand palette. Use subtle texture (grid, topographic lines, or particle effects) against a deep dark base. Leave generous space for text.",
    "Design a composition inspired by material science — abstract forms suggesting molecular structures or crystalline patterns in navy, teal, and subtle metallics. Clean, professional, and visually distinctive.",
  ]);
}

function pickRandom(options: string[]): string {
  return options[Math.floor(Math.random() * options.length)];
}

export interface GenerateImageResult {
  imageBase64: string;
  mimeType: string;
}

export async function generateBackgroundImage(
  article: Article,
  customPrompt?: string,
): Promise<GenerateImageResult> {
  const client = getClient();
  const prompt = buildPrompt(article, customPrompt);

  const response = await client.models.generateContent({
    model: IMAGE_MODEL,
    contents: prompt,
    config: {
      responseModalities: ["TEXT", "IMAGE"],
    },
  });

  const parts = response.candidates?.[0]?.content?.parts ?? [];
  for (const part of parts) {
    if (part.inlineData?.data && part.inlineData.mimeType?.startsWith("image/")) {
      return {
        imageBase64: part.inlineData.data,
        mimeType: part.inlineData.mimeType,
      };
    }
  }

  throw new Error(
    "The AI did not return an image. Please try again — each attempt produces a unique result.",
  );
}

export function isGeminiConfigured(): boolean {
  return !!process.env.GEMINI_API_KEY;
}
