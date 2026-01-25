"use client";

import { useEffect, useMemo, useState } from "react";
import { SuggestionCard } from "../components/SuggestionCard";
import { VIBES, type DomainResults, type NameIdea, type Vibe } from "../lib/domainBrand/types";
import { checkDomains, generateIdeas } from "../lib/domainBrand/client";



const FAVORITES_KEY = "dbf:favorites:v1";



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
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [showSavedOnly, setShowSavedOnly] = useState(false);


  useEffect(() => {
    try {
      const raw = localStorage.getItem(FAVORITES_KEY);
      if (!raw) return;

      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) {
        setFavorites(new Set(parsed.filter((x) => typeof x === "string")));
      }
    } catch {
      // Ignore malformed storage
    }
  }, []);

  useEffect(() => {
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(Array.from(favorites)));
  } catch {
    // Ignore write errors (private mode/quota/etc.)
  }
}, [favorites]);



  const canGenerate = niche.trim().length > 0;

  const visibleSortedIdeas = useMemo(() => {
    const base = showSavedOnly
      ? ideas.filter((idea) => favorites.has(idea.name))
      : ideas;

    return [...base].sort((a, b) => b.score - a.score);
  }, [ideas, favorites, showSavedOnly]);



async function onGenerate() {
  setError(null);
  setDomainResults({}); // clear old domain checks when generating new ideas

  if (!canGenerate) {
    setIdeas([]);
    setError("Please enter a niche (example: “pickleball apparel”).");
    return;
  }

  setLoading(true);
  try {
    const next = await generateIdeas(niche, vibe);
    setIdeas(next);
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
    const results = await checkDomains(
      ideas.map((i) => i.name),
      ["com", "co", "shop"]
    );
    setDomainResults(results);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Domain check failed.";
    alert(msg);
    setDomainResults({});
  } finally {
    setCheckingDomains(false);
  }
}

function onToggleFavorite(name: string) {
  setFavorites((prev) => {
    const next = new Set(prev);

    if (next.has(name)) {
      next.delete(name);
    } else {
      next.add(name);
    }

    return next;
  });
}


function onSave(name: string) {
  alert(`Favorites coming next (LocalStorage). You clicked: ${name}`);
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
      <div className="mb-3 flex items-center justify-between gap-4"></div>
        <div className="mb-3 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold">Suggestions</h2>

            <label className="mt-1 flex items-center gap-2 text-xs text-gray-600">
              <input
                type="checkbox"
                checked={showSavedOnly}
                onChange={(e) => setShowSavedOnly(e.target.checked)}
              />
              Show saved only
            </label>
          </div>

          <span className="text-xs text-gray-600">
            {visibleSortedIdeas.length} result{visibleSortedIdeas.length === 1 ? "" : "s"}
          </span>
        </div>


          {visibleSortedIdeas.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-gray-300 p-6 text-sm text-gray-600">
              Enter a niche and click <span className="font-medium">Generate</span>{" "}
              to see ideas here.
            </div>
          ) : (
            <ul className="grid gap-3">
              {visibleSortedIdeas.map((idea) => (
                <SuggestionCard
                  key={idea.name}
                  idea={idea}
                  domainResults={domainResults}
                  checkingDomains={checkingDomains}
                  hasIdeas={ideas.length > 0}
                  onCheckDomains={onCheckDomains}
                  isFavorite={favorites.has(idea.name)}
                  onToggleFavorite={onToggleFavorite}
                />
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
