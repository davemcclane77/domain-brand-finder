"use client";

import { useMemo, useState } from "react";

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

type DomainStatus = {
  domain: string;
  tld: string;
  available: boolean;
};

type DomainResults = Record<string, DomainStatus[]>;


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
  // Simple placeholder scoring so the UI feels real.
  // We’ll replace later with a better algorithm.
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

export default function HomePage() {
  const [niche, setNiche] = useState("");
  const [vibe, setVibe] = useState<Vibe>("Fun");
  const [ideas, setIdeas] = useState<NameIdea[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [domainResults, setDomainResults] = useState<DomainResults>({});
  const [checkingDomains, setCheckingDomains] = useState(false);



  const canGenerate = niche.trim().length > 0;

  const sortedIdeas = useMemo(() => {
    return [...ideas].sort((a, b) => b.score - a.score);
  }, [ideas]);


async function onGenerate() {
  setError(null);
  setDomainResults({});

  if (!canGenerate) {
    setIdeas([]);
    setError("Please enter a niche (example: “pickleball apparel”).");
    return;
  }

  setLoading(true);
  try {
    const qs = new URLSearchParams({
      niche: niche.trim(),
      vibe,
    });

    const res = await fetch(`/api/generate?${qs.toString()}`);

    if (!res.ok) {
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      throw new Error(data?.error ?? `Request failed (${res.status})`);
    }

    const data = (await res.json()) as { ideas: NameIdea[] };
    setIdeas(data.ideas);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Something went wrong.";
    setError(msg);
    setIdeas([]);
  } finally {
    setLoading(false);
  }
}

async function onCheckDomains() {
  if (ideas.length === 0) return;

  setCheckingDomains(true);
  try {
    const names = ideas.map((i) => i.name);

    const res = await fetch("/api/domains/check", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        names,
        tlds: ["com", "co", "shop"],
      }),
    });

    if (!res.ok) {
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      throw new Error(data?.error ?? `Domain check failed (${res.status})`);
    }

    const data = (await res.json()) as { results: DomainResults };
    setDomainResults(data.results ?? {});
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Domain check failed.";
    setDomainResults({});
    alert(msg);
  } finally {
    setCheckingDomains(false);
  }
}



  return (
    <main className="min-h-screen bg-white text-black">
      <div className="mx-auto max-w-3xl px-4 py-10">
        <header className="mb-8">
          <h1 className="text-3xl font-semibold tracking-tight">
            Domain + Brand Finder
          </h1>
          <p className="mt-2 text-sm text-gray-600">
            Generate brand name ideas, then we’ll check domains next.
          </p>
        </header>

        <section className="rounded-2xl border border-gray-200 p-4 shadow-sm">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="md:col-span-2">
              <label className="text-sm font-medium" htmlFor="niche">
                Niche
              </label>
              <input
                id="niche"
                value={niche}
                onChange={(e) => setNiche(e.target.value)}
                placeholder='e.g., "pickleball apparel"'
                className="mt-2 w-full rounded-xl border border-gray-300 px-3 py-2 outline-none focus:border-black"
              />
            </div>

            <div>
              <label className="text-sm font-medium" htmlFor="vibe">
                Vibe
              </label>
              <select
                id="vibe"
                value={vibe}
                onChange={(e) => setVibe(e.target.value as Vibe)}
                className="mt-2 w-full rounded-xl border border-gray-300 bg-white px-3 py-2 outline-none focus:border-black"
              >
                {VIBES.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">

          <button
            type="button"
            onClick={onGenerate}
            className="rounded-xl bg-black px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-40"
            disabled={!canGenerate || loading}
          >
            {loading ? "Generating..." : "Generate"}
          </button>


            <p className="text-xs text-gray-600">
              MVP: local-only favorites, export later.
            </p>
          </div>

          {error ? (
            <p className="mt-3 text-sm text-red-600">{error}</p>
          ) : null}
        </section>

        <section className="mt-8">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Suggestions</h2>
            <span className="text-xs text-gray-600">
              {sortedIdeas.length} result{sortedIdeas.length === 1 ? "" : "s"}
            </span>
          </div>

          {sortedIdeas.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-gray-300 p-6 text-sm text-gray-600">
              Enter a niche and click <span className="font-medium">Generate</span>{" "}
              to see ideas here.
            </div>
          ) : (
            <ul className="grid gap-3">
              {sortedIdeas.map((idea) => (
                <li
                  key={idea.name}
                  className="rounded-2xl border border-gray-200 p-4 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="text-base font-semibold">{idea.name}</div>
                      <div className="mt-1 flex flex-wrap gap-2">
                        {idea.tags.map((t) => (
                          <span
                            key={t}
                            className="rounded-full border border-gray-200 px-2 py-0.5 text-xs text-gray-700"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="text-xs text-gray-600">Score</div>
                      <div className="text-lg font-semibold">{idea.score}</div>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="rounded-xl border border-gray-300 px-3 py-1.5 text-xs font-medium hover:border-black"
                      onClick={() => alert("Favorites coming next (LocalStorage).")}
                    >
                      Save
                    </button>

                    <button
                      type="button"
                      className="rounded-xl border border-gray-300 px-3 py-1.5 text-xs font-medium hover:border-black disabled:cursor-not-allowed disabled:opacity-40"
                      onClick={onCheckDomains}
                      disabled={checkingDomains || ideas.length === 0}
                    >
                      {checkingDomains ? "Checking..." : "Check domains"}
                    </button>

                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
