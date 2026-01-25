"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { SuggestionCard } from "../components/SuggestionCard";
import { VIBES, type DomainResults, type NameIdea, type Vibe } from "../lib/domainBrand/types";
import { checkDomains, generateIdeas } from "../lib/domainBrand/client";



const FAVORITES_KEY_V2 = "dbf:favorites:v2"; // NameIdea[]
const FAVORITES_KEY_V1 = "dbf:favorites:v1"; // string[]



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
  const [favorites, setFavorites] = useState<Map<string, NameIdea>>(new Map());
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [importMode, setImportMode] = useState<"merge" | "replace">("merge");

  const importFileRef = useRef<HTMLInputElement | null>(null);



useEffect(() => {
  try {
    // 1) Try v2 first (new format: NameIdea[])
    const rawV2 = localStorage.getItem(FAVORITES_KEY_V2);
    if (rawV2) {
      const parsed = JSON.parse(rawV2) as unknown;

      if (Array.isArray(parsed)) {
        const safeIdeas: NameIdea[] = parsed
          .filter((x): x is NameIdea => {
            if (!x || typeof x !== "object") return false;
            const obj = x as Record<string, unknown>;
            return (
              typeof obj.name === "string" &&
              typeof obj.score === "number" &&
              Array.isArray(obj.tags) &&
              obj.tags.every((t) => typeof t === "string")
            );
          });

        setFavorites(new Map(safeIdeas.map((idea) => [idea.name, idea])));
        return; // ✅ done
      }
    }

    // 2) Fallback: migrate v1 -> v2 (old format: string[])
    const rawV1 = localStorage.getItem(FAVORITES_KEY_V1);
    if (!rawV1) return;

    const parsedV1 = JSON.parse(rawV1) as unknown;
    if (!Array.isArray(parsedV1)) return;

    const names = parsedV1.filter((x) => typeof x === "string") as string[];

    // Create minimal NameIdea objects (since v1 didn’t store score/tags)
    const migratedIdeas: NameIdea[] = names.map((name) => ({
      name,
      score: 50,
      tags: ["saved"],
    }));

    // Save v2 + load into state
    localStorage.setItem(FAVORITES_KEY_V2, JSON.stringify(migratedIdeas));
    setFavorites(new Map(migratedIdeas.map((idea) => [idea.name, idea])));

    // Optional cleanup: remove v1 after successful migration
    localStorage.removeItem(FAVORITES_KEY_V1);
  } catch {
    // Ignore malformed storage
  }
}, []);


useEffect(() => {
  try {
    localStorage.setItem(
      FAVORITES_KEY_V2,
      JSON.stringify(Array.from(favorites.values()))
    );
  } catch {
    // Ignore write errors (private mode/quota/etc.)
  }
}, [favorites]);




  const canGenerate = niche.trim().length > 0;

const visibleSortedIdeas = useMemo(() => {
  const base: NameIdea[] = showSavedOnly
    ? Array.from(favorites.values())   // ✅ saved items persist across refresh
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

function onToggleFavorite(idea: NameIdea) {
  setFavorites((prev) => {
    const next = new Map(prev);

    if (next.has(idea.name)) {
      next.delete(idea.name);
    } else {
      next.set(idea.name, idea);
    }

    return next;
  });
}


// Helpers for exporting favorites
function getFavoritesArray(): NameIdea[] {
  return Array.from(favorites.values());
}

function downloadTextFile(filename: string, content: string, mime = "text/plain") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();

  URL.revokeObjectURL(url);
}

async function onCopyFavoritesJson() {
  const data = getFavoritesArray();
  const json = JSON.stringify(data, null, 2);

  try {
    await navigator.clipboard.writeText(json);
    alert("Copied favorites JSON to clipboard.");
  } catch {
    // Fallback if clipboard is blocked
    downloadTextFile("favorites.json", json, "application/json");
    alert("Clipboard blocked — downloaded favorites.json instead.");
  }
}

function onDownloadFavoritesJson() {
  const data = getFavoritesArray();
  const json = JSON.stringify(data, null, 2);
  downloadTextFile("favorites.json", json, "application/json");
}

function csvEscape(value: string) {
  // Wrap in quotes and escape existing quotes
  return `"${value.replace(/"/g, '""')}"`;
}

function onDownloadFavoritesCsv() {
  const data = getFavoritesArray();

  const header = ["name", "score", "tags"].join(",");
  const rows = data.map((idea) => {
    const name = csvEscape(idea.name);
    const score = String(idea.score);
    const tags = csvEscape(idea.tags.join("|")); // pipe-delimited tags in one cell
    return [name, score, tags].join(",");
  });

  const csv = [header, ...rows].join("\n");
  downloadTextFile("favorites.csv", csv, "text/csv");
}



function onSave(name: string) {
  alert(`Favorites coming next (LocalStorage). You clicked: ${name}`);
}

// Helpers for importing favorites
function isNameIdea(x: unknown): x is NameIdea {
  if (!x || typeof x !== "object") return false;
  const obj = x as Record<string, unknown>;
  return (
    typeof obj.name === "string" &&
    obj.name.trim().length > 0 &&
    typeof obj.score === "number" &&
    Number.isFinite(obj.score) &&
    Array.isArray(obj.tags) &&
    obj.tags.every((t) => typeof t === "string")
  );
}

function normalizeIdea(idea: NameIdea): NameIdea {
  const name = idea.name.trim().slice(0, 80);
  const score = idea.score;

  const tags = idea.tags
    .slice(0, 20)
    .map((t) => String(t).trim().slice(0, 40))
    .filter(Boolean);

  return { name, score, tags };
}


async function onImportFavoritesFile(file: File, mode: "merge" | "replace") {
  const text = await file.text();

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    alert("Import failed: file is not valid JSON.");
    return;
  }

  if (!Array.isArray(parsed)) {
    alert("Import failed: expected a JSON array of favorites.");
    return;
  }

  const ideas = parsed.filter(isNameIdea).map(normalizeIdea);
  const MAX_IMPORT = 2000;
  const limited = ideas.slice(0, MAX_IMPORT);


  if (limited.length === 0) {
    alert("Import failed: no valid favorites found in the file.");
    return;
  }

  setFavorites((prev) => {
    const next = mode === "replace" ? new Map<string, NameIdea>() : new Map(prev);

    for (const idea of limited) {
      next.set(idea.name, idea); // merge by name
    }

    return next;
  });

  alert(
    `Imported ${limited.length} favorite${limited.length === 1 ? "" : "s"} (${mode}).`
  );
}

function onPickImportFile() {
  importFileRef.current?.click();
}

async function onImportInputChange(e: React.ChangeEvent<HTMLInputElement>) {
  const file = e.target.files?.[0];
  // Reset value so picking the same file again triggers onChange
  e.target.value = "";

  if (!file) return;

  try {
    await onImportFavoritesFile(file, importMode);
  } catch {
    alert("Import failed: unable to read file.");
  }
    if (file.size > 1_000_000) {
    alert("Import failed: file too large (max 1MB).");
    return;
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
      <div className="mb-3 flex items-center justify-between gap-4"></div>
        <div className="mb-3 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold">Suggestions</h2>

          <div className="mt-2 inline-flex rounded-xl border border-gray-200 p-1 text-xs">
            <button
              type="button"
              onClick={() => setShowSavedOnly(false)}
              className={
                "rounded-lg px-3 py-1 " +
                (!showSavedOnly ? "bg-black text-white" : "text-gray-700")
              }
            >
              All
            </button>

            <button
              type="button"
              onClick={() => setShowSavedOnly(true)}
              className={
                "rounded-lg px-3 py-1 " +
                (showSavedOnly ? "bg-black text-white" : "text-gray-700")
              }
            >
              Saved ({favorites.size})
            </button>
          </div>

          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onCopyFavoritesJson}
              disabled={favorites.size === 0}
              className="rounded-lg border border-gray-300 px-3 py-1 text-xs disabled:opacity-40"
            >
              Copy JSON
            </button>

            <button
              type="button"
              onClick={onDownloadFavoritesJson}
              disabled={favorites.size === 0}
              className="rounded-lg border border-gray-300 px-3 py-1 text-xs disabled:opacity-40"
            >
              Download JSON
            </button>

            <button
              type="button"
              onClick={onDownloadFavoritesCsv}
              disabled={favorites.size === 0}
              className="rounded-lg border border-gray-300 px-3 py-1 text-xs disabled:opacity-40"
            >
              Download CSV
            </button>
          </div>
             
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <select
                value={importMode}
                onChange={(e) => setImportMode(e.target.value as "merge" | "replace")}
                className="rounded-lg border border-gray-300 bg-white px-2 py-1 text-xs"
                aria-label="Import mode"
              >
                <option value="merge">Import: Merge</option>
                <option value="replace">Import: Replace</option>
              </select>

              <button
                type="button"
                onClick={onPickImportFile}
                className="rounded-lg border border-gray-300 px-3 py-1 text-xs"
              >
                Import JSON
              </button>

              <input
                ref={importFileRef}
                type="file"
                accept="application/json"
                onChange={onImportInputChange}
                className="hidden"
              />
            </div>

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
                  onToggleFavorite={() => onToggleFavorite(idea)}
                />
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
