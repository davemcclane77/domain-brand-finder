import { NextRequest } from "next/server";
import { jsonError, jsonOk } from "../../_lib/http";
import type { DomainResults } from "@/lib/domainBrand/types";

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
      // 🔧 KEEP YOUR EXISTING MOCK LOGIC HERE
      const results: DomainResults = {};

      for (const name of names) {
        results[name] = tlds.map((tld) => ({
          domain: `${name}.${tld}`,       // ✅ required
          tld,                            // ✅ required
          available: Math.random() > 0.5, // ✅ required
        }));
      }

      return jsonOk({ results });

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
