// Hearth — planning math: the 50/30/20 check and the what-if calculator.

import { monthTotals, spentByCategory, round2 } from './store.js';

export const NEEDS = ['housing', 'groceries', 'transport', 'utilities', 'health'];
export const WANTS = ['dining', 'entertainment', 'shopping', 'subscriptions', 'education', 'personal', 'pets'];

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

export function lightestMonths(history) {
  return [...history].sort((a, b) => a.spent - b.spent);
}
