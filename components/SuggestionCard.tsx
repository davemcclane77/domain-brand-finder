import type { DomainResults, NameIdea } from "@/lib/domainBrand/types";

type Props = {
  idea: NameIdea;
  domainResults: DomainResults;
  checkingDomains: boolean;
  hasIdeas: boolean;
  onCheckDomains: () => void;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  checkedAt?: number;
  cacheTtlMs?: number;
};


export function SuggestionCard({
  idea,
  domainResults,
  checkingDomains,
  hasIdeas,
  onCheckDomains,
  isFavorite,
  onToggleFavorite,
  checkedAt,
  cacheTtlMs,
}: Props) {
  const results = domainResults[idea.name];

  const now = Date.now();
const ageMs = checkedAt ? now - checkedAt : null;
const isStale = typeof ageMs === "number" && cacheTtlMs ? ageMs > cacheTtlMs : false;

function formatAge(ms: number) {
  const mins = Math.floor(ms / 60000);
  if (mins < 1) return "just now";
  if (mins === 1) return "1 min ago";
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  return hrs === 1 ? "1 hr ago" : `${hrs} hrs ago`;
}

  

  return (
    <li className="rounded-2xl border border-gray-200 p-4 shadow-sm">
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
        onClick={onToggleFavorite}
        >
        {isFavorite ? "Saved ✅" : "Save"}
        </button>


        <button
          type="button"
          className="rounded-xl border border-gray-300 px-3 py-1.5 text-xs font-medium hover:border-black disabled:cursor-not-allowed disabled:opacity-40"
          onClick={onCheckDomains}
          disabled={checkingDomains || !hasIdeas}
        >
          {checkingDomains ? "Checking..." : "Check domains"}
        </button>
      </div>

{results?.length ? (
  <div className="mt-3 flex flex-wrap gap-2">
    {results.map((d) => (
      <span
        key={d.domain}
        className="rounded-full border border-gray-200 px-2 py-0.5 text-xs"
        title={d.domain}
      >
        .{d.tld}: {d.available ? "✅ available" : "❌ taken"}
      </span>
    ))}
  </div>
) : null}

{results?.length && checkedAt ? (
  <p
    className={
      "mt-1 text-xs " + (isStale ? "text-amber-700" : "text-gray-500")
    }
  >
    {isStale ? "Stale • " : ""}
    Checked {formatAge(Date.now() - checkedAt)}
  </p>
) : null}

    </li>
  );
}
