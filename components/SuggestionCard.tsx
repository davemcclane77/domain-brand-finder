import type { DomainResults, NameIdea } from "@/lib/domainBrand/types";

type Props = {
  idea: NameIdea;
  domainResults: DomainResults;
  checkingDomains: boolean;
  hasIdeas: boolean;
  onCheckDomains: () => void;

  isFavorite: boolean;
  onToggleFavorite: (name: string) => void;
};


export function SuggestionCard({
  idea,
  domainResults,
  checkingDomains,
  hasIdeas,
  onCheckDomains,
  isFavorite,
  onToggleFavorite,
}: Props) {
  const results = domainResults[idea.name];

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
        onClick={() => onToggleFavorite(idea.name)}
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
    </li>
  );
}
