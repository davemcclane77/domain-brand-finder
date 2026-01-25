
import type { DomainResults, NameIdea, Vibe } from "./types";

export async function generateIdeas(niche: string, vibe: Vibe): Promise<NameIdea[]> {
  const qs = new URLSearchParams({ niche: niche.trim(), vibe });

  const res = await fetch(`/api/generate?${qs.toString()}`);
  if (!res.ok) {
    const data = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(data?.error ?? `Request failed (${res.status})`);
  }

  const data = (await res.json()) as { ideas: NameIdea[] };
  return data.ideas;
}

export async function checkDomains(
  names: string[],
  tlds: string[] = ["com", "co", "shop"]
): Promise<DomainResults> {
  const res = await fetch("/api/domains/check", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ names, tlds }),
  });

  if (!res.ok) {
    const data = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(data?.error ?? `Domain check failed (${res.status})`);
  }

  const data = (await res.json()) as { results: DomainResults };
  return data.results ?? {};
}