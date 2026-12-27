"use client";
import type { Doc } from "@/lib/types";

const LOOK = { ad: "bg-[#ffe9e2]", contract: "bg-sheet", receipt: "bg-yellow", other: "bg-sheet" } as const;

function parts(text: string, quotes: { quote: string; bad: boolean }[]) {
  const spans: { from: number; to: number; bad: boolean }[] = [];
  for (const { quote, bad } of quotes) {
    const re = quote.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/['‘’]/g, "['‘’]").replace(/["“”]/g, '["“”]').replace(/\s+/g, "\\s+");
    const m = new RegExp(re, "i").exec(text);
    if (m) spans.push({ from: m.index, to: m.index + m[0].length, bad });
  }
  spans.sort((a, b) => a.from - b.from || b.to - a.to);
  const out: { s: string; hit?: boolean; bad?: boolean }[] = [];
  let at = 0;
  for (const p of spans) {
    if (p.from < at) continue;
    out.push({ s: text.slice(at, p.from) }, { s: text.slice(p.from, p.to), hit: true, bad: p.bad });
    at = p.to;
  }
  return [...out, { s: text.slice(at) }];
}

export function Paper({ doc, quotes, busy, onChange, onRemove }: {
  doc: Doc; quotes: { quote: string; bad: boolean }[]; busy: boolean; onChange?: (text: string) => void; onRemove?: () => void;
}) {
  const editing = onChange && !busy && !quotes.length && !doc.image;
  return (
    <article className={`sheet flex min-h-72 flex-col rounded-[3px] ${LOOK[doc.kind]}`} data-doc={doc.id}>
      <header className="flex items-baseline justify-between gap-2 border-b border-ink/15 px-4 py-2.5">
        <h3 className="font-semibold">{doc.title}</h3>
        {onRemove && !busy && <button onClick={onRemove} className="text-sm text-soft underline underline-offset-2 hover:text-ink">Remove</button>}
      </header>
      {doc.image && !doc.text && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={doc.image} alt={`Photo of ${doc.title}`} className="m-4 max-h-80 object-contain" />
      )}
      {editing ? (
        <textarea aria-label={`Text of ${doc.title}`} value={doc.text} onChange={(e) => onChange(e.target.value)} placeholder="Paste or type the text here"
          className="min-h-80 flex-1 resize-none bg-transparent px-4 py-3 font-mono text-[13px] leading-[1.45]" />
      ) : (
        <p className="flex-1 whitespace-pre-wrap px-4 py-3 font-mono text-[13px] leading-[1.45]">
          {parts(doc.text, quotes).map((p, i) => (p.hit ? <mark key={i} className={p.bad ? "bad" : ""}>{p.s}</mark> : p.s))}
        </p>
      )}
    </article>
  );
}
