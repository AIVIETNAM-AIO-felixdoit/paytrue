"use client";
import { animate, AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { takeHome } from "@/lib/sim";
import type { Facts } from "@/lib/types";

export const money = (n: number, cur = "USD") => (cur === "USD" ? "$" : `${cur} `) + Math.round(n).toLocaleString("en-US");

function Rolling({ value, cur }: { value: number; cur: string }) {
  const [shown, setShown] = useState(value);
  const last = useRef(value);
  useEffect(() => {
    const c = animate(last.current, value, { duration: 0.8, ease: [0.2, 0.7, 0.2, 1], onUpdate: (v) => { last.current = v; setShown(v); } });
    return () => c.stop();
  }, [value]);
  return <>{money(shown, cur)}</>;
}

export function PaySlip({ facts }: { facts: Facts }) {
  const { promised, contract, deductions } = facts;
  const cur = (contract ?? promised)?.currency ?? "USD";
  const now = promised || contract ? takeHome(facts) : 0;
  const gone = promised && contract ? promised.monthly - now : 0;
  return (
    <section aria-label="Monthly pay" className="sheet perf bg-sheet rounded-b-[3px] px-6 pb-6 pt-7">
      <div className="flex items-baseline justify-between">
        <h2 className="font-semibold">What reaches the worker each month</h2>
        {promised && <p className="text-soft">Ad: <span className={contract ? "line-through decoration-red decoration-2" : ""}>{money(promised.monthly, cur)}</span></p>}
      </div>
      <p aria-live="polite" className={`mt-1 text-[clamp(4.5rem,9vw,8rem)] font-extrabold leading-none tabular-nums tracking-[-0.03em] transition-colors duration-500 ${gone > 0 ? "text-red" : promised ? "text-green" : "text-line"}`}>
        <Rolling value={now} cur={cur} />
      </p>
      <ul className="mt-5 min-h-44 font-mono text-[15px]">
        {!promised && !contract && <li className="font-sans text-soft">The number appears once the papers are read.</li>}
        <AnimatePresence>
          {promised && contract && contract.monthly !== promised.monthly && (
            <Row key="base" label="Contract wage is lower than the ad" n={promised.monthly - contract.monthly} cur={cur} />
          )}
          {deductions.map((d) => <Row key={d.quote} label={d.label} n={d.monthly} cur={cur} />)}
        </AnimatePresence>
      </ul>
      {gone > 0 && <p className="border-t-2 border-ink pt-3 text-lg font-semibold">{Math.round((gone / promised!.monthly) * 100)}% of the promised pay is gone.</p>}
    </section>
  );
}

function Row({ label, n, cur }: { label: string; n: number; cur: string }) {
  return (
    <motion.li initial={{ opacity: 0, y: -46, rotate: -2 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ duration: 0.6, ease: [0.2, 0.7, 0.2, 1] }}
      className="flex justify-between gap-4 border-b border-dashed border-line py-1.5">
      <span>{label}</span><span className="whitespace-nowrap font-bold text-red">- {money(n, cur)}</span>
    </motion.li>
  );
}
