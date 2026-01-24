import { NextRequest } from "next/server";

type Vibe =
  | "Fun"
  | "Premium"
  | "Athletic"
  | "Tech"
  | "Minimal"
  | "Street"
  | "Luxury";

type NameIdea = {
  name: string;
  score: number;
  tags: string[];
};

const VIBES: Vibe[] = [
  "Fun",
  "Premium",
  "Athletic",
  "Tech",
  "Minimal",
  "Street",
  "Luxury",
];

function scoreIdea(name: string, vibe: Vibe): number {
  const base = Math.min(100, 50 + name.length * 2);
  const vibeBonus =
    vibe === "Premium" || vibe === "Luxury"
      ? 10
      : vibe === "Tech"
        ? 8
        : vibe === "Athletic"
          ? 6
          : 4;
  return Math.min(100, base + vibeBonus);
}

function generateMockIdeas(niche: string, vibe: Vibe): NameIdea[] {
  const clean = niche.trim();
  const seed = clean.length > 0 ? clean : "YourBrand";

  const parts = seed
    .split(/\s+/)
    .map((p) => p.replace(/[^a-z0-9]/gi, ""))
    .filter(Boolean);

  const core = parts.length ? parts[0] : "Brand";

  const candidates = [
    `${core}Labs`,
    `${core}Works`,
    `${core}Co`,
    `${core}Supply`,
    `${core}Studio`,
    `${core}Collective`,
    `${core}Goods`,
    `${core}House`,
  ];

  const tagsByVibe: Record<Vibe, string[]> = {
    Fun: ["playful", "friendly"],
    Premium: ["premium", "refined"],
    Athletic: ["performance", "active"],
    Tech: ["modern", "innovative"],
    Minimal: ["clean", "simple"],
    Street: ["bold", "urban"],
    Luxury: ["luxury", "elevated"],
  };

  return candidates.map((name) => ({
    name,
    score: scoreIdea(name, vibe),
    tags: tagsByVibe[vibe],
  }));
}

function isVibe(x: string | null): x is Vibe {
  return !!x && (VIBES as readonly string[]).includes(x);
}

export function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);

  const niche = (searchParams.get("niche") ?? "").trim();
  const vibeRaw = searchParams.get("vibe");

  if (!niche) {
    return Response.json(
      { error: "Missing required query param: niche" },
      { status: 400 }
    );
  }

  const vibe: Vibe = isVibe(vibeRaw) ? vibeRaw : "Fun";

  const ideas = generateMockIdeas(niche, vibe);

  return Response.json({
    niche,
    vibe,
    ideas,
  });
}
