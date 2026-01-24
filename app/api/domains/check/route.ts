import { NextRequest } from "next/server";

type CheckRequest = {
  names: string[];
  tlds: string[];
};

type DomainStatus = {
  domain: string;
  tld: string;
  available: boolean;
};

function toSlug(name: string): string {
  return name.trim().toLowerCase().replace(/[^a-z0-9]/g, "");
}

function mockAvailability(domain: string): boolean {
  let hash = 0;
  for (let i = 0; i < domain.length; i++) {
    hash = (hash * 31 + domain.charCodeAt(i)) >>> 0;
  }
  return hash % 100 < 35;
}

export async function POST(req: NextRequest) {
  let body: CheckRequest | null = null;

  try {
    body = (await req.json()) as CheckRequest;
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const names = Array.isArray(body?.names) ? body!.names : [];
  const tlds = Array.isArray(body?.tlds) ? body!.tlds : [];

  if (names.length === 0) {
    return Response.json(
      { error: "Missing required field: names (array)" },
      { status: 400 }
    );
  }

  const cleanedTlds = (tlds.length ? tlds : ["com", "co", "shop"])
    .map((t) => t.trim().replace(/^\./, "").toLowerCase())
    .filter(Boolean);

  const results: Record<string, DomainStatus[]> = {};

  for (const rawName of names) {
    const base = toSlug(rawName);

    results[rawName] = cleanedTlds.map((tld) => {
      const domain = `${base}.${tld}`;
      return { domain, tld, available: mockAvailability(domain) };
    });
  }

  return Response.json({ tlds: cleanedTlds, results });
}
