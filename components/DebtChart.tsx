"use client";
import { motion } from "motion/react";
import type { simulate } from "@/lib/sim";
import { money } from "./PaySlip";

const W = 1000, H = 340, L = 64, R = 24, T = 40, B = 40;

export function DebtChart({ sim, cur }: { sim: ReturnType<typeof simulate>; cur: string }) {
  const last = sim.contract.payoffMonth ?? sim.length;
  const months = Math.min(60, Math.max(sim.length, last, sim.promise.payoffMonth ?? 0));
  const a = sim.promise.balances.slice(0, months + 1), b = sim.contract.balances.slice(0, months + 1);
  const top = Math.max(...a, ...b) * 1.08;
  const x = (m: number) => L + (m / months) * (W - L - R);
  const y = (v: number) => T + (1 - v / top) * (H - T - B);
  const line = (v: number[]) => v.map((d, m) => `${m ? "L" : "M"}${x(m).toFixed(1)} ${y(d).toFixed(1)}`).join("");
  const say = (m: number | null) => (m === null ? "never clears" : `month ${m}`);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(months * t));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img"
      aria-label={`Debt of ${money(sim.debt, cur)}. On the promised pay it clears in ${say(sim.promise.payoffMonth)}. On the contract: ${say(sim.contract.payoffMonth)}.`}>
      {[0, sim.debt].map((v) => (
        <g key={v}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="var(--line)" /><text x={L - 8} y={y(v) + 5} textAnchor="end" fontSize="15" fill="var(--soft)">{money(v, cur)}</text></g>
      ))}
      {ticks.map((m) => <text key={m} x={x(m)} y={H - 12} textAnchor={m === months ? "end" : m === 0 ? "start" : "middle"} fontSize="15" fill="var(--soft)">{m === 0 ? "Departure" : `Month ${m}`}</text>)}
      <motion.path d={`${line(b)}L${x(b.length - 1)} ${y(0)}L${x(0)} ${y(0)}Z`} fill="var(--pink)" initial={{ opacity: 0 }} animate={{ opacity: 0.7 }} transition={{ duration: 1, delay: 1 }} />
      <motion.path d={line(b)} fill="none" stroke="var(--red)" strokeWidth="4" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 2, ease: "easeInOut" }} />
      <motion.path d={line(a)} fill="none" stroke="var(--green)" strokeWidth="4" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.9, ease: "easeInOut" }} />
      {sim.promise.payoffMonth !== null && sim.promise.payoffMonth <= months && (
        <g><circle cx={x(sim.promise.payoffMonth)} cy={y(0)} r="7" fill="var(--green)" />
          <text x={x(sim.promise.payoffMonth) + 12} y={y(0) - 14} fontSize="19" fontWeight="700" fill="var(--green)">Ad: month {sim.promise.payoffMonth}</text></g>
      )}
      {sim.contract.payoffMonth !== null && sim.contract.payoffMonth <= months && (
        <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.7, duration: 0.5 }}>
          <circle cx={x(sim.contract.payoffMonth)} cy={y(0)} r="7" fill="var(--red)" />
          <text x={Math.min(x(sim.contract.payoffMonth), W - R)} y={y(0) - 72} textAnchor="end" fontSize="19" fontWeight="700" fill="var(--red)">Contract: month {sim.contract.payoffMonth}</text>
        </motion.g>
      )}
    </svg>
  );
}
