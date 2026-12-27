export type DocKind = "ad" | "contract" | "receipt" | "other";
export type Doc = { id: string; kind: DocKind; title: string; text: string; image?: string };

export type Period = "month" | "week" | "year";
export type Pay = { amount: number; period: Period; monthly: number; currency: string; doc: string; quote: string };
export type Deduction = { label: string; monthly: number; doc: string; quote: string };
export type Upfront = { label: string; amount: number; monthlyRate: number; doc: string; quote: string };
export type Fact = { months: number; doc: string; quote: string };

export type Facts = {
  promised?: Pay;
  contract?: Pay;
  deductions: Deduction[];
  upfront: Upfront[];
  withheld?: Fact;
  length?: Fact;
};

export const INDICATORS = [
  "Abuse of vulnerability",
  "Deception",
  "Restriction of movement",
  "Isolation",
  "Physical and sexual violence",
  "Intimidation and threats",
  "Retention of identity documents",
  "Withholding of wages",
  "Debt bondage",
  "Abusive working and living conditions",
  "Excessive overtime",
] as const;
export type Indicator = (typeof INDICATORS)[number];

export type Conflict = { title: string; doc_a: string; quote_a: string; doc_b: string; quote_b: string; why: string };
export type Flag = { indicator: Indicator; doc: string; quote: string; why: string };
export type Question = { en: string; local: string };

export type AgentEvent =
  | { t: "status"; text: string }
  | { t: "transcript"; doc: string; text: string }
  | { t: "promised"; pay: Pay }
  | { t: "contract"; pay: Pay }
  | { t: "deduction"; item: Deduction }
  | { t: "upfront"; item: Upfront }
  | { t: "withheld"; item: Fact }
  | { t: "length"; item: Fact }
  | { t: "conflict"; item: Conflict }
  | { t: "flag"; item: Flag }
  | { t: "simulated"; living: number }
  | { t: "questions"; language: string; items: Question[] }
  | { t: "rejected"; tool: string; reason: string }
  | { t: "summary"; text: string }
  | { t: "error"; text: string }
  | { t: "done"; turns: number; rejected: number };
