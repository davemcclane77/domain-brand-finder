import { NextRequest } from "next/server";
import { jsonError, jsonOk } from "../../_lib/http";
import type { DomainResults } from "@/lib/domainBrand/types";

type CacheEntry<T> = { value: T; expiresAt: number };

const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const domainCache = new Map<string, CacheEntry<unknown>>();

function makeCacheKey(names: string[], tlds: string[]) {
  // Normalize to reduce duplicate keys: trim, lowercase, sort.
  const n = names.map((s) => s.trim().toLowerCase()).sort().join(",");
  const t = tlds.map((s) => s.trim().toLowerCase()).sort().join(",");
  return `names=${n}|tlds=${t}`;
}

function cacheGet<T>(key: string): T | null {
  const entry = domainCache.get(key);
  if (!entry) return null;

  if (Date.now() > entry.expiresAt) {
    domainCache.delete(key);
    return null;
  }

  return entry.value as T;
}

function cacheSet<T>(key: string, value: T) {
  domainCache.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS });
}



export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      names?: unknown;
      tlds?: unknown;
    };

    const names = Array.isArray(body.names)
      ? body.names.filter((n): n is string => typeof n === "string")
      : [];

    const tlds = Array.isArray(body.tlds)
      ? body.tlds.filter((t): t is string => typeof t === "string")
      : ["com", "co", "shop"];

    if (names.length === 0) {
      return jsonError("BAD_REQUEST", "No domain names provided.", 400);
    }

    const mode = process.env.DBF_API_MODE ?? "mock";

    if (mode === "mock") {

      const cacheKey = makeCacheKey(names, tlds);
      const cached = cacheGet<{ results: DomainResults }>(cacheKey);
      if (cached) {
      console.log("domain check: cache hit");
        return jsonOk(cached);
      }
      console.log("domain check: cache miss");

      // 🔧 KEEP YOUR EXISTING MOCK LOGIC HERE
      const results: DomainResults = {};

      for (const name of names) {
        results[name] = tlds.map((tld) => ({
          domain: `${name}.${tld}`,       // ✅ required
          tld,                            // ✅ required
          available: Math.random() > 0.5, // ✅ required
        }));
      }

      const payload = { results };
      cacheSet(cacheKey, payload);


      return jsonOk(payload);

    }

    // 🚧 Live mode placeholder
    return jsonError(
      "UPSTREAM_ERROR",
      "Live domain check not configured yet.",
      501
    );
  } catch {
    return jsonError("INTERNAL_ERROR", "Invalid JSON body.", 400);
  }
}
