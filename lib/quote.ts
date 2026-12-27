/** Checks that stop the model from inventing evidence. No AI in this file. */
const norm = (s: string) =>
  s.normalize("NFKC").toLowerCase().replace(/[“”„]/g, '"').replace(/[‘’]/g, "'").replace(/[–—]/g, "-").replace(/\s+/g, " ").trim();

export const quoteExists = (text: string, quote: string) => norm(quote).length >= 6 && norm(text).includes(norm(quote));

const WORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, eighteen: 18, "twenty-four": 24, "thirty-six": 36 };

/** Every number written in a string: "USD 1,200.50" gives 1200.5, "two months" gives 2. */
export function numbersIn(s: string): number[] {
  const digits = (s.match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map((n) => Number(n.replace(/,/g, "")));
  const words = (s.toLowerCase().match(/[a-z]+(?:-[a-z]+)?/g) ?? []).flatMap((w) => (w in WORDS ? [WORDS[w]] : []));
  return [...digits, ...words];
}
export const numberInQuote = (n: number, quote: string) => numbersIn(quote).some((x) => Math.abs(x - n) < 0.005);
