
import type { DomainResults, DomainStatus, NameIdea, Vibe } from "./types";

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


const DOMAIN_CACHE_PREFIX = "dbf:domains:v1:";
const DOMAIN_CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes

type DomainCacheEntry = {
  ts: number; // timestamp when cached
  statuses: DomainStatus[];
};

function domainCacheKey(name: string) {
  return `${DOMAIN_CACHE_PREFIX}${name.trim().toLowerCase()}`;
}

function loadDomainCache(name: string): DomainCacheEntry | null {
  try {
    const raw = localStorage.getItem(domainCacheKey(name));
    if (!raw) return null;

    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return null;

    const obj = parsed as Record<string, unknown>;
    const ts = typeof obj.ts === "number" ? obj.ts : 0;
    const statusesRaw = Array.isArray(obj.statuses) ? obj.statuses : null;
    if (!ts || !statusesRaw) return null;

    const statuses = statusesRaw.filter((s): s is DomainStatus => {
      if (!s || typeof s !== "object") return false;
      const o = s as Record<string, unknown>;
      return (
        typeof o.domain === "string" &&
        typeof o.tld === "string" &&
        typeof o.available === "boolean"
      );
    });

    return { ts, statuses };
  } catch {
    return null;
  }
}

function saveDomainCache(name: string, statuses: DomainStatus[]) {
  try {
    const entry: DomainCacheEntry = { ts: Date.now(), statuses };
    localStorage.setItem(domainCacheKey(name), JSON.stringify(entry));
  } catch {
    // ignore quota/private mode/etc.
  }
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
  const normalizedNames = names.map((n) => n.trim()).filter(Boolean);
  const normalizedTlds = tlds.map((t) => t.trim().toLowerCase()).filter(Boolean);

  // 1) Try cache
  const results: DomainResults = {};
  const missingNames: string[] = [];

  for (const name of normalizedNames) {
    const cached = loadDomainCache(name);
    const isFresh = cached && Date.now() - cached.ts <= DOMAIN_CACHE_TTL_MS;

    if (!cached || !isFresh) {
      missingNames.push(name);
      continue;
    }

    // Make sure cache contains all requested TLDs
    const cachedTlds = new Set(cached.statuses.map((s) => s.tld.toLowerCase()));
    const hasAll = normalizedTlds.every((t) => cachedTlds.has(t));

    if (!hasAll) {
      missingNames.push(name);
      continue;
    }

    results[name] = cached.statuses;
  }

  // 2) If everything is cached, return immediately
  if (missingNames.length === 0) {
    return results;
  }

  // 3) Fetch missing names only
  const res = await fetch("/api/domains/check", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ names: missingNames, tlds: normalizedTlds }),
  });

  const data = await parseApi<{ results: DomainResults }>(res);

  // 4) Merge + write to cache
  for (const [name, statuses] of Object.entries(data.results ?? {})) {
    results[name] = statuses;
    saveDomainCache(name, statuses);
  }

  return results;
}

