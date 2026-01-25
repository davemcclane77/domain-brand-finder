export type Vibe =
  | "Fun"
  | "Premium"
  | "Athletic"
  | "Tech"
  | "Minimal"
  | "Street"
  | "Luxury";

export type NameIdea = {
  name: string;
  score: number;
  tags: string[];
};

export type DomainStatus = {
  domain: string;
  tld: string;
  available: boolean;
};

export type DomainResults = Record<string, DomainStatus[]>;

export const VIBES: Vibe[] = [
  "Fun",
  "Premium",
  "Athletic",
  "Tech",
  "Minimal",
  "Street",
  "Luxury",
];
