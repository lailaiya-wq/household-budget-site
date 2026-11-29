import { SEED } from './data.js';

export const STORAGE_KEY = 'hearth-budget-v1';

function deepCopy(value) {
  return JSON.parse(JSON.stringify(value));
}
export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.transactions) && Array.isArray(parsed.categories)) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn('Hearth: saved data unreadable, reseeding.', err);
  }
  const fresh = deepCopy(SEED);
  saveState(fresh);
  return fresh;
}

export function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function resetState() {
  const fresh = deepCopy(SEED);
  saveState(fresh);
  return fresh;
}
export function money(amount) {
  const n = Number(amount) || 0;
  return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function round2(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}
export function todayISO() {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return d.getFullYear() + '-' + m + '-' + day;
}

export function prettyDate(iso) {
  const parts = String(iso).split('-');
  if (parts.length !== 3) return iso;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return months[Number(parts[1]) - 1] + ' ' + Number(parts[2]);
}
export function monthTotals(state) {
  let income = 0;
  let spent = 0;
  for (const t of state.transactions) {
    if (t.kind === 'income') income += Number(t.amount) || 0;
    else spent += Number(t.amount) || 0;
  }
  return { income: round2(income), spent: round2(spent), saved: round2(income - spent) };
}

export function monthHistory(state) {
  const totals = monthTotals(state);
  return state.history.map((m, i) => i === state.history.length - 1 ? { ...m, income: totals.income, spent: totals.spent } : m);
}

export function spentByCategory(state) {
  const out = {};
  for (const c of state.categories) out[c.id] = 0;
  for (const t of state.transactions) {
    if (t.kind === 'expense' && out[t.category] !== undefined) {
      out[t.category] = round2(out[t.category] + (Number(t.amount) || 0));
    }
  }
  return out;
}

export function totalBudget(state) {
  return round2(state.categories.reduce((a, c) => a + (Number(c.budget) || 0), 0));
}

export function unpaidBills(state) {
  return state.bills.filter((b) => !b.paid).sort((a, b) => a.dueDay - b.dueDay);
}

export function unpaidBillsTotal(state) {
  return round2(unpaidBills(state).reduce((a, b) => a + (Number(b.amount) || 0), 0));
}

export function newId(prefix) {
  return prefix + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
}

export function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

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
