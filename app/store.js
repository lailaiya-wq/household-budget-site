// Hearth — state: localStorage persistence plus money and date helpers.
// One job: hold the household's data, load it, save it, and answer sums.

import { SEED } from './data.js';

export const STORAGE_KEY = 'hearth-budget-v1';

const SEED_GOAL_DATES = new Map(SEED.goals.map((goal) => [goal.id, goal.targetDate]));

function needsGoalDate(goal) {
  return goal && typeof goal === 'object' && SEED_GOAL_DATES.has(goal.id) &&
    !Object.prototype.hasOwnProperty.call(goal, 'targetDate');
}

// Upgrade v2 goals in place and return the same state. A date property that
// exists (including an explicit blank or null) always belongs to the user.
export function normalizeState(state) {
  if (state && Array.isArray(state.goals)) {
    for (const goal of state.goals) {
      if (needsGoalDate(goal)) goal.targetDate = SEED_GOAL_DATES.get(goal.id);
    }
  }
  return state;
}

function deepCopy(value) {
  return JSON.parse(JSON.stringify(value));
}

// Load saved state, or seed a fresh copy of the demo month.
export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.transactions) && Array.isArray(parsed.categories)) {
        const migrated = Array.isArray(parsed.goals) && parsed.goals.some(needsGoalDate);
        normalizeState(parsed);
        if (migrated) {
          try {
            saveState(parsed);
          } catch (err) {
            // Keep the household's data even when storage cannot persist the upgrade.
            console.warn('Hearth: could not save demo goal dates.', err);
          }
        }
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
  localStorage.setItem(STORAGE_KEY, JSON.stringify(normalizeState(state)));
}

export function resetState() {
  const fresh = deepCopy(SEED);
  saveState(fresh);
  return fresh;
}

// ---- money helpers ----
export function money(amount) {
  const n = Number(amount) || 0;
  return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function moneyShort(amount) {
  const n = Number(amount) || 0;
  if (Math.abs(n) >= 1000) return '$' + (n / 1000).toFixed(1) + 'k';
  return '$' + n.toFixed(0);
}

export function round2(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

// ---- date helpers ----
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

// ---- sums over the current state ----
export function monthTotals(state) {
  let income = 0;
  let spent = 0;
  for (const t of state.transactions) {
    if (t.kind === 'income') income += Number(t.amount) || 0;
    else spent += Number(t.amount) || 0;
  }
  return { income: round2(income), spent: round2(spent), saved: round2(income - spent) };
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

export function categoryById(state, id) {
  return state.categories.find((c) => c.id === id) || null;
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
