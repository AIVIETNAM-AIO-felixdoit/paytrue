import type { Facts, Period } from "./types.ts";

export const toMonthly = (amount: number, period: Period) =>
  period === "year" ? amount / 12 : period === "week" ? (amount * 52) / 12 : amount;

export const takeHome = (f: Facts) =>
  (f.contract?.monthly ?? f.promised?.monthly ?? 0) - f.deductions.reduce((s, d) => s + d.monthly, 0);

export type Run = {
  /** Debt left at the end of each month. balances[0] is the day of departure. */
  balances: number[];
  /** First month the debt reaches zero, or null if it does not within MAX_MONTHS. */
  payoffMonth: number | null;
  interest: number;
};
const MAX_MONTHS = 120;

/**
 * Month by month: interest is added, then everything left after living costs goes to the debt.
 * While wages are withheld the worker earns nothing, so living costs are added to the debt.
 */
export function runDebt(o: { debt: number; monthlyRate: number; income: number; living: number; withheldMonths: number }): Run {
  let debt = o.debt;
  let interest = 0;
  const balances = [debt];
  if (debt <= 0) return { balances, payoffMonth: 0, interest: 0 };
  for (let m = 1; m <= MAX_MONTHS; m++) {
    const i = debt * o.monthlyRate;
    interest += i;
    const paid = m <= o.withheldMonths ? -o.living : o.income - o.living;
    debt = Math.max(0, debt + i - paid);
    balances.push(debt);
    if (debt === 0) return { balances, payoffMonth: m, interest };
  }
  return { balances, payoffMonth: null, interest };
}

export function simulate(f: Facts, living: number) {
  const debt = f.upfront.reduce((s, u) => s + u.amount, 0);
  const monthlyRate = debt ? f.upfront.reduce((s, u) => s + u.amount * u.monthlyRate, 0) / debt : 0;
  const base = { debt, monthlyRate, living };
  return {
    debt,
    monthlyRate,
    takeHome: takeHome(f),
    length: f.length?.months ?? 24,
    promise: runDebt({ ...base, income: f.promised?.monthly ?? f.contract?.monthly ?? 0, withheldMonths: 0 }),
    contract: runDebt({ ...base, income: takeHome(f), withheldMonths: f.withheld?.months ?? 0 }),
  };
}
