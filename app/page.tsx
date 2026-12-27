"use client";
import { motion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { DebtChart } from "@/components/DebtChart";
import { Paper } from "@/components/Paper";
import { money, PaySlip } from "@/components/PaySlip";
import { SAMPLE } from "@/lib/sample";
import { simulate } from "@/lib/sim";
import { INDICATORS, type AgentEvent, type Conflict, type Doc, type DocKind, type Facts, type Flag, type Question } from "@/lib/types";

const LANGUAGES = ["Vietnamese", "Indonesian", "Filipino", "Nepali", "Bengali", "Hindi", "Burmese", "Thai", "Spanish"];
const KIND_LABEL: Record<DocKind, string> = { ad: "Job ad", contract: "Contract", receipt: "Fee receipt", other: "Other paper" };
type Result = { facts: Facts; conflicts: Conflict[]; flags: Flag[]; questions: Question[]; language: string; living: number | null; summary: string; log: { text: string; bad?: boolean }[]; end?: { turns: number; rejected: number } };
const EMPTY: Result = { facts: { deductions: [], upfront: [] }, conflicts: [], flags: [], questions: [], language: "", living: null, summary: "", log: [] };

function apply(r: Result, e: AgentEvent): Result {
  const say = (text: string, bad = false) => [...r.log, { text, bad }];
  const f = r.facts;
  switch (e.t) {
    case "status": return { ...r, log: say(e.text) };
    case "transcript": return { ...r, log: say("Photo turned into text") };
    case "promised": return { ...r, facts: { ...f, promised: e.pay }, log: say(`Promised pay: ${money(e.pay.monthly, e.pay.currency)}`) };
    case "contract": return { ...r, facts: { ...f, contract: e.pay }, log: say(`Contract wage: ${money(e.pay.monthly, e.pay.currency)}`) };
    case "deduction": return { ...r, facts: { ...f, deductions: [...f.deductions, e.item] }, log: say(`Deduction: ${e.item.label}`) };
    case "upfront": return { ...r, facts: { ...f, upfront: [...f.upfront, e.item] }, log: say(`Paid before leaving: ${e.item.label}`) };
    case "withheld": return { ...r, facts: { ...f, withheld: e.item }, log: say(`Wages held back: ${e.item.months} months`) };
    case "length": return { ...r, facts: { ...f, length: e.item }, log: say(`Contract length: ${e.item.months} months`) };
    case "conflict": return { ...r, conflicts: [...r.conflicts, e.item], log: say(`Contradiction: ${e.item.title}`) };
    case "flag": return { ...r, flags: [...r.flags, e.item], log: say(`Warning sign: ${e.item.indicator}`) };
    case "simulated": return { ...r, living: e.living, log: say("Debt calculated month by month") };
    case "questions": return { ...r, questions: e.items, language: e.language, log: say(`Questions for the agency: ${e.items.length}`) };
    case "summary": return { ...r, summary: e.text };
    case "rejected": return { ...r, log: say(`Rejected by the checker: ${e.reason}`, true) };
    case "error": return { ...r, log: say(e.text, true) };
    case "done": return { ...r, end: e, log: say(`Finished in ${e.turns} rounds. The checker rejected ${e.rejected} claims.`) };
  }
}

async function shrink(file: File): Promise<string> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = bmp.width * k; c.height = bmp.height * k;
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.8);
}

export default function Home() {
  const [docs, setDocs] = useState<Doc[]>(SAMPLE);
  const [language, setLanguage] = useState("Vietnamese");
  const [r, setR] = useState<Result>(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [recorded, setRecorded] = useState(false);
  const [living, setLiving] = useState(100);
  const [copied, setCopied] = useState(false);
  const log = useRef<HTMLOListElement>(null);
  const isSample = docs === SAMPLE;
  const started = r.log.length > 0;

  useEffect(() => { log.current?.scrollTo({ top: 1e6, behavior: "smooth" }); }, [r.log.length]);

  const show = async (e: AgentEvent) => {
    if (e.t === "transcript") setDocs((d) => d.map((x) => (x.id === e.doc ? { ...x, text: e.text } : x)));
    if (e.t === "simulated") setLiving(e.living);
    if (e.t === "error") setError(e.text);
    setR((x) => apply(x, e));
    // Tool calls arrive in bursts. A short pause lets people follow each one.
    await new Promise((ok) => setTimeout(ok, e.t === "deduction" || e.t === "contract" ? 700 : 280));
  };

  const play = async (replay: boolean) => {
    setR(EMPTY); setError(""); setBusy(true); setRecorded(replay);
    try {
      const res = replay ? await fetch("/recorded-run.ndjson")
        : await fetch("/api/check", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ docs: docs.map((d) => (d.image ? { ...d, text: "" } : d)), language }) });
      if (!res.ok || !res.body) throw new Error(replay ? "The recorded run could not be loaded." : (await res.json().catch(() => null))?.error ?? "The check could not start.");
      const rd = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let buf = "";
      for (;;) {
        const { value, done } = await rd.read();
        buf += value ?? "";
        const lines = buf.split("\n");
        buf = done ? "" : lines.pop()!;
        for (const l of lines) if (l.trim()) await show(JSON.parse(l));
        if (done) break;
      }
    } catch (e) { setError(e instanceof Error ? e.message : "Something went wrong."); }
    setBusy(false);
  };

  const add = (d: Omit<Doc, "id">) => { setR(EMPTY); setDocs((x) => [...(x === SAMPLE ? [] : x), { ...d, id: `doc${Date.now().toString(36)}` }].slice(0, 5)); };
  const upload = async (files: FileList | null) => {
    for (const f of Array.from(files ?? [])) {
      try { add({ kind: "other", title: f.name.replace(/\.\w+$/, "").slice(0, 40), text: "", image: await shrink(f) }); }
      catch { setError(`${f.name} is not a photo this browser can open.`); }
    }
  };

  const quotes = useMemo(() => {
    const m = new Map<string, { quote: string; bad: boolean }[]>();
    const put = (doc: string, quote: string, bad: boolean) => m.set(doc, [...(m.get(doc) ?? []), { quote, bad }]);
    const f = r.facts;
    if (f.promised) put(f.promised.doc, f.promised.quote, false);
    if (f.contract) put(f.contract.doc, f.contract.quote, false);
    f.deductions.forEach((d) => put(d.doc, d.quote, true));
    f.upfront.forEach((d) => put(d.doc, d.quote, true));
    if (f.withheld) put(f.withheld.doc, f.withheld.quote, true);
    r.flags.forEach((d) => put(d.doc, d.quote, true));
    r.conflicts.forEach((c) => { put(c.doc_a, c.quote_a, true); put(c.doc_b, c.quote_b, true); });
    return m;
  }, [r]);

  const cur = (r.facts.contract ?? r.facts.promised)?.currency ?? "USD";
  const sim = r.living !== null ? simulate(r.facts, living) : null;
  const title = (id: string) => docs.find((d) => d.id === id)?.title ?? id;

  return (
    <main className="mx-auto max-w-[1440px] px-4 pb-20 sm:px-8">
      <header className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4 py-6">
        <div>
          <h1 className="text-4xl font-extrabold tracking-[-0.02em]">PayTrue</h1>
          <p className="mt-1 max-w-xl text-lg text-soft">Put the ad, the contract and the fee receipt side by side before you sign for a job abroad.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2">Questions in
            <select value={language} disabled={busy} onChange={(e) => setLanguage(e.target.value)} className="h-11 rounded-md border border-ink/30 bg-sheet px-3">
              {LANGUAGES.map((l) => <option key={l}>{l}</option>)}
            </select>
          </label>
          <button onClick={() => play(false)} disabled={busy || !docs.length} className="h-11 rounded-md bg-ink px-6 text-lg font-semibold text-white transition hover:bg-[#28404d] disabled:opacity-60">
            {busy ? "Checking the papers" : "Check these papers"}
          </button>
        </div>
      </header>

      {error && (
        <div role="alert" className="mb-5 flex flex-wrap items-center gap-4 rounded-md border-2 border-red bg-sheet px-4 py-3">
          <p>{error}</p>
          {isSample && !busy && <button onClick={() => play(true)} className="font-semibold underline underline-offset-2">Play a recorded run of the sample</button>}
        </div>
      )}
      {recorded && <p className="mb-5 rounded-md bg-yellow px-4 py-3">This is a recording of an earlier real check of the sample papers, not a live one.</p>}

      <div className="grid gap-6 xl:grid-cols-[1.45fr_1fr]">
        <section aria-label="Papers">
          <div className="grid items-start gap-4 md:grid-cols-2 lg:grid-cols-[.8fr_1.35fr_.85fr]">
            {docs.map((d) => (
              <Paper key={d.id} doc={d} quotes={quotes.get(d.id) ?? []} busy={busy}
                onChange={isSample ? undefined : (text) => setDocs((x) => x.map((y) => (y.id === d.id ? { ...y, text } : y)))}
                onRemove={isSample ? undefined : () => { setR(EMPTY); setDocs((x) => x.filter((y) => y.id !== d.id)); }} />
            ))}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[15px]">
            <label className="cursor-pointer font-semibold underline underline-offset-2 focus-within:outline-3">Add photos
              <input type="file" accept="image/*" multiple disabled={busy} className="sr-only" onChange={(e) => { upload(e.target.files); e.target.value = ""; }} />
            </label>
            {(["ad", "contract", "receipt"] as DocKind[]).map((k) => (
              <button key={k} disabled={busy} onClick={() => add({ kind: k, title: KIND_LABEL[k], text: "" })} className="underline underline-offset-2">Type a {KIND_LABEL[k].toLowerCase()}</button>
            ))}
            {!isSample && <button disabled={busy} onClick={() => { setDocs(SAMPLE); setR(EMPTY); }} className="underline underline-offset-2">Back to the sample</button>}
          </div>
          <p className="mt-2 text-sm text-soft">{isSample ? "These sample papers are fictional. " : ""}Papers are sent to Meta&apos;s Muse model to be read. PayTrue does not store them. Cover names and ID numbers first.</p>
        </section>

        <div className="flex flex-col gap-4">
          <PaySlip facts={r.facts} />
          <section aria-label="What the agent is doing" className="rounded-md bg-ink px-5 py-4 text-white">
            <h2 className="font-semibold">Agent steps</h2>
            <ol ref={log} className="mt-2 h-36 overflow-y-auto font-mono text-[14px] leading-6" tabIndex={0}>
              {!started && <li className="text-white/70">Press &quot;Check these papers&quot; to start.</li>}
              {r.log.map((l, i) => <li key={i} className={l.bad ? "text-[#ffb3a6]" : ""}>{l.text}</li>)}
              {busy && <li className="animate-pulse text-white/70">Working</li>}
            </ol>
          </section>
        </div>
      </div>

      {sim && sim.debt > 0 && (
        <Block title={sim.contract.payoffMonth === null ? "On this contract, the debt never clears" : `The debt takes ${sim.contract.payoffMonth} of the ${sim.length} contract months to clear`}>
          <div className="grid gap-6 lg:grid-cols-[1fr_260px]">
            <DebtChart key={r.living} sim={sim} cur={cur} />
            <div className="text-[15px]">
              <p>Starting debt {money(sim.debt, cur)} at {+(sim.monthlyRate * 100).toFixed(2)}% a month.{r.facts.withheld ? ` No pay for the first ${r.facts.withheld.months} months.` : ""}</p>
              <p className="mt-3">Interest paid on the contract: <strong>{sim.contract.payoffMonth === null ? "keeps growing" : money(sim.contract.interest, cur)}</strong></p>
              <label className="mt-5 block font-semibold">Living costs: {money(living, cur)} a month
                <input type="range" min={0} max={Math.max(300, living)} step={10} value={living} onChange={(e) => setLiving(+e.target.value)} className="mt-2 w-full accent-ink" />
              </label>
              <p className="mt-2 text-soft">An assumption. Move it to match real spending. This chart is plain arithmetic, not AI.</p>
            </div>
          </div>
        </Block>
      )}

      {r.conflicts.length > 0 && (
        <Block title="Where the papers disagree">
          <ul className="divide-y divide-line">
            {r.conflicts.map((c, i) => (
              <motion.li key={i} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="grid gap-x-6 gap-y-2 py-4 lg:grid-cols-[1.1fr_1fr_1fr]">
                <div><h3 className="font-semibold">{c.title}</h3><p className="text-[15px] text-soft">{c.why}</p></div>
                <Quote from={title(c.doc_a)} text={c.quote_a} /><Quote from={title(c.doc_b)} text={c.quote_b} />
              </motion.li>
            ))}
          </ul>
        </Block>
      )}

      {r.flags.length > 0 && (
        <Block title={`${new Set(r.flags.map((f) => f.indicator)).size} of the 11 ILO forced labour indicators have a matching line`}>
          <p className="max-w-3xl text-soft">The International Labour Organization uses these indicators as warning signs. A match is a reason to ask questions. It does not prove forced labour.</p>
          <ul className="mt-5 grid gap-x-8 gap-y-5 md:grid-cols-2 lg:grid-cols-3">
            {[...INDICATORS].sort((a, b) => Number(r.flags.some((f) => f.indicator === b)) - Number(r.flags.some((f) => f.indicator === a))).map((name) => {
              const f = r.flags.find((x) => x.indicator === name);
              return (
                <li key={name} className={f ? "" : "text-soft"}>
                  <h3 className={f ? "text-lg font-semibold text-red" : ""}>{name}</h3>
                  {f ? <><p className="text-[15px]">{f.why}</p><Quote from={title(f.doc)} text={f.quote} /></> : <p className="text-sm">No matching line found</p>}
                </li>
              );
            })}
          </ul>
        </Block>
      )}

      {r.questions.length > 0 && (
        <Block title="Ask the agency before you sign">
          <ol className="list-decimal space-y-4 pl-6">
            {r.questions.map((q, i) => <li key={i}><p className="text-lg font-semibold">{q.local}</p><p className="text-soft">{q.en}</p></li>)}
          </ol>
          <button className="mt-5 h-11 rounded-md border-2 border-ink px-5 font-semibold hover:bg-ink hover:text-white"
            onClick={async () => { await navigator.clipboard.writeText(r.questions.map((q, i) => `${i + 1}. ${q.local}\n   ${q.en}`).join("\n\n")); setCopied(true); setTimeout(() => setCopied(false), 2000); }}>
            {copied ? "Copied" : "Copy the questions"}
          </button>
          {r.summary && <p className="mt-6 max-w-3xl border-t border-line pt-4 text-lg">{r.summary}</p>}
        </Block>
      )}

      <footer className="mt-10 max-w-3xl text-[15px] text-soft">
        PayTrue is a student prototype. It can miss things or misread a photo, and it is not legal advice. Before signing, speak to a labour office, a union or a migrant support group you trust.
      </footer>
    </main>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <motion.section initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: [0.2, 0.7, 0.2, 1] }} className="sheet bg-sheet mt-6 rounded-[3px] px-6 py-6">
      <h2 className="mb-4 text-2xl font-bold tracking-[-0.01em]">{title}</h2>{children}
    </motion.section>
  );
}
function Quote({ from, text }: { from: string; text: string }) {
  return <blockquote className="mt-1 font-mono text-[14px]"><mark className="bad">{text}</mark><cite className="mt-0.5 block font-sans text-sm not-italic text-soft">{from}</cite></blockquote>;
}
