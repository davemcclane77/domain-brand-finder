import { NextRequest } from "next/server";
import { jsonError, jsonOk } from "../_lib/http";
import { VIBES, type NameIdea, type Vibe } from "@/lib/domainBrand/types";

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

function isVibe(x: unknown): x is Vibe {
  return typeof x === "string" && (VIBES as readonly string[]).includes(x);
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { niche?: unknown; vibe?: unknown };

    const niche = typeof body.niche === "string" ? body.niche.trim() : "";
    if (!niche) {
      return jsonError("BAD_REQUEST", "Missing required field: niche", 400);
    }

    const vibe: Vibe = isVibe(body.vibe) ? body.vibe : "Fun";

    const mode = process.env.DBF_API_MODE ?? "mock";

    if (mode === "mock") {
      const ideas = generateMockIdeas(niche, vibe);
      return jsonOk({ niche, vibe, ideas });
    }

    // Live mode placeholder (we’ll wire external API later)
    return jsonError("UPSTREAM_ERROR", "Live mode not configured yet.", 501);
  } catch {
    return jsonError("INTERNAL_ERROR", "Invalid JSON body.", 400);
  }
}
