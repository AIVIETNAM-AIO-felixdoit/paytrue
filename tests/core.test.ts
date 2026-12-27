import test from "node:test";
import assert from "node:assert/strict";
import { applyTool } from "../lib/agent.ts";
import { numberInQuote, quoteExists } from "../lib/quote.ts";
import { SAMPLE } from "../lib/sample.ts";
import { runDebt, simulate, toMonthly } from "../lib/sim.ts";
import type { AgentEvent, Facts } from "../lib/types.ts";

const call = (name: string, a: Record<string, unknown>, facts: Facts = { deductions: [], upfront: [] }) => {
  const events: AgentEvent[] = [];
  applyTool(name, a, SAMPLE, facts, (e) => events.push(e), "Vietnamese");
  return { events, facts };
};
const q = { doc: "contract", quote: "a basic wage of USD 780 per month" };

test("quotes match across case, spacing and curly quotes", () => {
  assert.ok(quoteExists("Keep the Worker’s\n passport", "the worker's passport"));
  assert.ok(!quoteExists("Keep the passport", "keep the visa"));
  assert.ok(!quoteExists("USD 780", "USD"));
});
test("numbers are read from digits and words", () => {
  assert.ok(numberInQuote(1200, "USD 1,200 per month"));
  assert.ok(numberInQuote(2, "the first two months"));
  assert.ok(!numberInQuote(120, "USD 1,200 per month"));
});
test("a correct claim is recorded", () => {
  assert.equal(call("record_pay", { side: "contract", amount: 780, period: "month", currency: "USD", ...q }).facts.contract?.monthly, 780);
});
test("an invented quote is rejected", () => {
  assert.throws(() => call("record_pay", { side: "contract", amount: 900, period: "month", currency: "USD", doc: "contract", quote: "a basic wage of USD 900" }), /not in document/);
});
test("a number that is not in the quote is rejected", () => {
  assert.throws(() => call("record_pay", { side: "contract", amount: 900, period: "month", currency: "USD", ...q }), /does not appear/);
});
test("a quote credited to the wrong document is rejected", () => {
  assert.throws(() => call("flag_indicator", { indicator: "Debt bondage", why: "x", doc: "ad", quote: "Placement fee: USD 4,800" }), /not in document/);
});
test("an indicator outside the ILO list is rejected", () => {
  assert.throws(() => call("flag_indicator", { indicator: "Low pay", why: "x", ...q }), /ILO/);
});
test("the same deduction cannot be counted twice", () => {
  const facts: Facts = { deductions: [], upfront: [] };
  const a = { label: "Meals", monthly: 90, doc: "contract", quote: "meals, USD 90" };
  call("record_deduction", a, facts);
  assert.throws(() => call("record_deduction", a, facts), /already/);
});
test("weekly and yearly pay convert to monthly", () => {
  assert.equal(toMonthly(12000, "year"), 1000);
  assert.equal(toMonthly(300, "week"), 1300);
});
test("debt with no interest clears in debt / payment months", () => {
  assert.equal(runDebt({ debt: 1000, monthlyRate: 0, income: 300, living: 100, withheldMonths: 0 }).payoffMonth, 5);
});
test("debt that grows faster than the payment never clears", () => {
  assert.equal(runDebt({ debt: 10000, monthlyRate: 0.05, income: 300, living: 100, withheldMonths: 0 }).payoffMonth, null);
});
test("sample case: 5 months on the promise, 23 on the contract", () => {
  const c = { doc: "x", quote: "x" };
  const r = simulate({
    promised: { amount: 1200, monthly: 1200, period: "month", currency: "USD", ...c }, contract: { amount: 780, monthly: 780, period: "month", currency: "USD", ...c },
    deductions: [120, 90, 85, 35].map((monthly) => ({ label: "x", monthly, ...c })),
    upfront: [{ label: "fee", amount: 4800, monthlyRate: 0.03, ...c }], withheld: { months: 2, ...c }, length: { months: 24, ...c },
  }, 100);
  assert.deepEqual([r.takeHome, r.promise.payoffMonth, r.contract.payoffMonth], [450, 5, 23]);
});
