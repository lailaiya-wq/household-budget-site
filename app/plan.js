// Hearth — planning math: the 50/30/20 check and the what-if calculator.
// One job: turn the month's real figures into answers a household can act on.
// The 50/30/20 rule splits after-tax income into needs (50%), wants (30%)
// and savings (20%). The grouping below is the standard one for a household:
// a roof, food, getting around, light and water, and health are needs;
// eating out, fun, shopping, subscriptions, learning, grooming and the cat
// are wants. Nothing here is a guess: every dollar comes from the state.

import { monthTotals, spentByCategory, round2 } from './store.js';

export const NEEDS = ['housing', 'groceries', 'transport', 'utilities', 'health'];
export const WANTS = ['dining', 'entertainment', 'shopping', 'subscriptions', 'education', 'personal', 'pets'];

// Actual needs / wants / saved for the month, each as dollars and as a
// share of income, against the rule's 50 / 30 / 20.
export function plan503020(state) {
  const totals = monthTotals(state);
  const byCat = spentByCategory(state);
  const sum = (ids) => round2(ids.reduce((a, id) => a + (byCat[id] || 0), 0));
  const needs = sum(NEEDS);
  const wants = sum(WANTS);
  const saved = totals.saved;
  const income = totals.income;
  const pct = (n) => (income > 0 ? Math.round((n / income) * 100) : 0);
  return {
    income,
    needs, wants, saved,
    needsPct: pct(needs), wantsPct: pct(wants), savedPct: pct(saved),
  };
}

// What one monthly cut would do. cut is dollars a month off one category.
// Returns the new projected spend and savings rate for the month, and what
// the cut is worth over a year. A cut larger than the category's spend is
// capped at the category's spend: you cannot cut more than you spend.
export function whatIf(state, categoryId, cut) {
  const totals = monthTotals(state);
  const byCat = spentByCategory(state);
  const spentInCat = byCat[categoryId] || 0;
  const realCut = Math.min(Math.max(0, round2(cut) || 0), spentInCat);
  const newSpent = round2(totals.spent - realCut);
  const newSaved = round2(totals.income - newSpent);
  const newRate = totals.income > 0 ? Math.round((newSaved / totals.income) * 100) : 0;
  return { realCut, newSpent, newSaved, newRate, yearly: round2(realCut * 12) };
}

// The lightest months of the history, cheapest first. Used for the
// "lightest month" line on the dashboard and in reports.
export function lightestMonths(history) {
  return [...history].sort((a, b) => a.spent - b.spent);
}
