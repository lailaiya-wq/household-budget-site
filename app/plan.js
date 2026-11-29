// Hearth — planning math for the November 2026 demo household.
// All new forecasts use a fixed demo date rather than the device clock.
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

const DEMO_TODAY = '2026-11-28';

function finiteNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

// Parse calendar components directly so comparisons never depend on timezone
// or Date's automatic correction of invalid dates such as February 30.
function planDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split('-').map(Number);
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  if (month < 1 || month > 12 || day < 1 || day > days[month - 1]) return null;
  return { iso: value, year, month, day };
}

function monthStartAfter(date, months) {
  const index = date.year * 12 + date.month - 1 + months;
  if (!Number.isSafeInteger(index)) return null;
  const year = Math.floor(index / 12);
  if (year < 0 || year > 9999) return null;
  const month = index % 12 + 1;
  return String(year).padStart(4, '0') + '-' + String(month).padStart(2, '0') + '-01';
}

function goalRemaining(goal) {
  return round2(Math.max(0, finiteNumber(goal.target) - finiteNumber(goal.saved)));
}

export function billUrgency(bill, demoDay = 28) {
  if (bill.paid) return 'Paid';
  return Number(bill.dueDay) < Number(demoDay) ? 'Overdue' : 'Due soon';
}

// Calendar-month distance from the demo date: March 2027 is four monthly
// contributions away. A valid deadline today or later this month gets one.
export function goalMonthlyNeeded(goal, today = DEMO_TODAY) {
  const remaining = goalRemaining(goal);
  const target = planDate(goal.targetDate);
  const current = planDate(today) || planDate(DEMO_TODAY);
  if (!target) {
    return { remaining, monthsLeft: null, monthlyNeeded: null, datePassed: false, targetDate: null };
  }
  const datePassed = target.iso < current.iso;
  const monthsLeft = datePassed ? 0 : Math.max(1,
    (target.year - current.year) * 12 + target.month - current.month);
  return {
    remaining,
    monthsLeft,
    monthlyNeeded: datePassed ? null : round2(remaining / monthsLeft),
    datePassed,
    targetDate: target.iso,
  };
}

// One monthly amount pays goals in deadline order. The first payment is next
// month; use the unrounded duration for the calendar so display rounding does
// not move a goal's finish date into an earlier month.
export function payoffPlan(state, monthlyAmount, today = DEMO_TODAY) {
  const current = planDate(today) || planDate(DEMO_TODAY);
  const amount = Number(monthlyAmount);
  const usableAmount = Number.isFinite(amount) && amount > 0;
  const goals = [...state.goals].sort((a, b) => {
    const aDate = planDate(a.targetDate);
    const bDate = planDate(b.targetDate);
    if (!aDate) return bDate ? 1 : 0;
    if (!bDate) return -1;
    return aDate.iso.localeCompare(bDate.iso);
  });
  let cumulativeRemaining = 0;
  return goals.map((goal) => {
    const remaining = goalRemaining(goal);
    cumulativeRemaining = round2(cumulativeRemaining + remaining);
    let monthsToFinish = null;
    let finishDate = null;
    if (remaining === 0) {
      monthsToFinish = 0;
      finishDate = monthStartAfter(current, 0);
    } else if (usableAmount) {
      const duration = cumulativeRemaining / amount;
      if (Number.isFinite(duration)) {
        monthsToFinish = round2(duration);
        finishDate = monthStartAfter(current, Math.ceil(duration));
      }
    }
    return { goal, remaining, cumulativeRemaining, monthsToFinish, finishDate };
  });
}

// A note belongs to its first textual first-name match. Word boundaries avoid
// assigning unrelated words such as "banana" or "benefit" to a person.
export function personSplit(state) {
  const names = ['Ana', 'Ben', 'Milo', 'Biscuit', 'Shared household'];
  const rows = names.map((person) => ({ person, income: 0, spent: 0, count: 0, share: 0 }));
  let totalSpent = 0;
  for (const transaction of state.transactions) {
    const match = String(transaction.note || '').match(/\b(Ana|Ben|Milo|Biscuit)\b/i);
    const index = match ? names.findIndex((name) => name.toLowerCase() === match[1].toLowerCase()) : 4;
    const row = rows[index];
    const amount = finiteNumber(transaction.amount);
    row.count += 1;
    if (transaction.kind === 'income') row.income += amount;
    if (transaction.kind === 'expense') {
      row.spent += amount;
      totalSpent += amount;
    }
  }
  totalSpent = round2(totalSpent);
  return rows.map((row) => {
    const spent = round2(row.spent);
    return { ...row, income: round2(row.income), spent, share: totalSpent > 0 ? round2(spent / totalSpent * 100) : 0 };
  });
}

export function weeklySpend(state) {
  const weeks = [[1, 7], [8, 14], [15, 21], [22, 30]].map(([startDay, endDay]) => ({
    label: 'Nov ' + startDay + '–' + endDay,
    startDay,
    endDay,
    spent: 0,
    share: 0,
    biggest: false,
  }));
  for (const transaction of state.transactions) {
    if (transaction.kind !== 'expense') continue;
    const date = planDate(transaction.date);
    if (!date || date.year !== 2026 || date.month !== 11) continue;
    const week = weeks.find((row) => date.day >= row.startDay && date.day <= row.endDay);
    week.spent += finiteNumber(transaction.amount);
  }
  for (const week of weeks) week.spent = round2(week.spent);
  const totalSpent = round2(weeks.reduce((sum, week) => sum + week.spent, 0));
  const biggest = Math.max(...weeks.map((week) => week.spent));
  return weeks.map((week) => ({
    ...week,
    share: totalSpent > 0 ? round2(week.spent / totalSpent * 100) : 0,
    biggest: biggest > 0 && week.spent === biggest,
  }));
}

// Every category gets a row, including empty categories. A flag describes one
// purchase taking at least 40% of its category and costing at least $50.
export function unusualSpend(state) {
  const expenses = state.transactions.filter((transaction) => transaction.kind === 'expense');
  const largest = [...expenses].sort((a, b) => finiteNumber(b.amount) - finiteNumber(a.amount)).slice(0, 3);
  const categories = state.categories.map((category) => {
    const transactions = expenses.filter((transaction) => transaction.category === category.id);
    const total = round2(transactions.reduce((sum, transaction) => sum + finiteNumber(transaction.amount), 0));
    const transaction = transactions.reduce((biggest, item) =>
      !biggest || finiteNumber(item.amount) > finiteNumber(biggest.amount) ? item : biggest, null);
    const amount = transaction ? finiteNumber(transaction.amount) : 0;
    const ratio = total > 0 ? amount / total * 100 : 0;
    return { category, transaction, total, share: round2(ratio), flagged: ratio >= 40 && amount >= 50 };
  });
  return { categories, largest };
}
