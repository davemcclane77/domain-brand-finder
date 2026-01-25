
import type { DomainResults, NameIdea, Vibe } from "./types";

type ApiOk<T> = { ok: true; data: T };
type ApiErr = { ok: false; error: { code: string; message: string } };
type ApiResp<T> = ApiOk<T> | ApiErr;

async function parseApi<T>(res: Response): Promise<T> {
  const payload = (await res.json().catch(() => null)) as ApiResp<T> | null;

  // If the server didn't return JSON, fall back to status text
  if (!payload) {
    throw new Error(`Request failed (${res.status})`);
  }

  if (!payload.ok) {
    throw new Error(payload.error?.message ?? `Request failed (${res.status})`);
  }

  return payload.data;
}


export async function generateIdeas(niche: string, vibe: Vibe): Promise<NameIdea[]> {
  const res = await fetch("/api/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ niche: niche.trim(), vibe }),
  });

  // API now returns { ok, data: { niche, vibe, ideas } }
  const data = await parseApi<{ niche: string; vibe: Vibe; ideas: NameIdea[] }>(res);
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

  // API should return { ok, data: { results } }
  const data = await parseApi<{ results: DomainResults }>(res);
  return data.results ?? {};
}
