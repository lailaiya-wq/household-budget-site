// Hearth page markup.

import { money, prettyDate, round2, monthTotals, monthHistory, spentByCategory, totalBudget, unpaidBills, unpaidBillsTotal, escapeHtml } from './store.js';
import { plan503020, whatIf, lightestMonths } from './plan.js';

const DEMO_DAY = 28; // demo month is "on" 28 November 2026
export const TOUR_KEY = 'hearth-tour-dismissed';

function emptyState(message, href, action) {
  return '<p class="empty-note">' + message + ' <a href="' + href + '">' + action + ' →</a></p>';
}

function categoryLabel(state, id) {
  const c = state.categories.find((x) => x.id === id);
  return c ? c.label : id;
}

function categoryColor(state, id) {
  const c = state.categories.find((x) => x.id === id);
  return c ? c.color : '#6b7c93';
}

function txRow(state, t) {
  const isIncome = t.kind === 'income';
  const sign = isIncome ? '+' : '−';
  const cls = isIncome ? 'amount income' : 'amount expense';
  const dot = isIncome ? '#2e5d43' : categoryColor(state, t.category);
  return (
    '<li class="tx-row"><span class="tx-dot" style="background:' + dot + '"></span>' +
    '<span class="tx-main"><span class="tx-note">' + escapeHtml(t.note) + '</span>' +
    '<span class="tx-meta">' + prettyDate(t.date) + ' · ' + (isIncome ? 'Income' : escapeHtml(categoryLabel(state, t.category))) + '</span></span>' +
    '<span class="' + cls + '">' + sign + money(t.amount) + '</span>' +
    '<button class="icon-btn" data-action="delete-tx" data-id="' + t.id + '" aria-label="Delete transaction">×</button></li>'
  );
}

function progressBar(pct, over) {
  const capped = Math.min(100, Math.max(0, pct));
  return '<div class="bar"><span class="bar-fill' + (over ? ' over' : '') + '" style="width:' + capped + '%"></span></div>';
}

export function renderDashboard(state) {
  const totals = monthTotals(state);
  const byCat = spentByCategory(state);
  const budgetTotal = totalBudget(state);
  const left = round2(budgetTotal - totals.spent);
  const dailyPace = round2(totals.spent / DEMO_DAY);
  const projected = round2(dailyPace * 30);
  const savingsRate = totals.income > 0 ? Math.round((totals.saved / totals.income) * 100) : 0;
  const lightest = lightestMonths(monthHistory(state));
  const lightestLine = lightest[0].month === 'Nov 2026'
    ? 'November is the lightest spending month of the last twelve — ' + money(lightest[1].spent - totals.spent) + ' less than ' + lightest[1].month.replace(' 2026', '') + '.'
    : lightest[0].month.replace(' 2026', '') + ' was the lightest month of the last twelve at ' + money(lightest[0].spent) + ' spent. November’s ' + money(totals.spent) + ' is ' + money(totals.spent - lightest[0].spent) + ' above it.';

  const slices = state.categories
    .map((c) => ({ label: c.label, value: byCat[c.id], color: c.color }))
    .filter((s) => s.value > 0)
    .sort((a, b) => b.value - a.value);

  const month = state.household.month.split(' ')[0];
  const pending = unpaidBills(state);
  const summary = 'In ' + escapeHtml(month) + ', ' + escapeHtml(state.household.name) + ' earned ' + money(totals.income) +
    ', spent ' + money(totals.spent) + ' and saved ' + money(totals.saved) + ' (' + savingsRate + '%)' +
    (slices.length ? ' — most spending went to ' + escapeHtml(slices[0].label) : ' — no spending recorded yet') +
    '; ' + pending.length + ' of ' + state.bills.length + ' bills remain unpaid.';
  const tour = localStorage.getItem(TOUR_KEY) ? '' :
    '<aside class="tour" aria-label="Start here"><strong>Start here</strong><ol>' +
    '<li><a href="#/dashboard/overview">Dashboard<span>See the month at a glance</span></a></li>' +
    '<li><a href="#/reports/plan-check">50/30/20 check<span>Compare your spending</span></a></li>' +
    '<li><a href="#/reports/what-if">What-if calculator<span>Try a monthly cut</span></a></li>' +
    '<li><a href="#/dashboard/bills-due">Bills due<span>See what’s still unpaid</span></a></li></ol>' +
    '<button class="icon-btn" data-action="dismiss-tour" aria-label="Dismiss start here guide">×</button></aside>';

  const legend = state.categories
    .map((c) => ({ ...c, value: byCat[c.id] }))
    .sort((a, b) => b.value - a.value)
    .map((s) => {
      const share = totals.spent > 0 ? Math.round((s.value / totals.spent) * 100) : 0;
      return '<li><span class="swatch" style="background:' + s.color + '"></span>' + escapeHtml(s.label) +
        '<span class="legend-val">' + money(s.value) + ' · ' + share + '%</span></li>';
    })
    .join('');

  const watch = state.categories
    .map((c) => ({ c, spent: byCat[c.id], pct: c.budget > 0 ? (byCat[c.id] / c.budget) * 100 : 0 }))
    .sort((a, b) => b.pct - a.pct)
    .slice(0, 3)
    .map((w) => {
      const over = w.spent > w.c.budget;
      return '<li class="watch-row"><span class="watch-name">' + escapeHtml(w.c.label) + '</span>' +
        '<span class="watch-num">' + money(w.spent) + ' of ' + money(w.c.budget) + (over ? ' — <b class="over-text">over budget</b>' : '') + '</span>' +
        progressBar(w.pct, over) + '</li>';
    })
    .join('');

  const bills = unpaidBills(state)
    .map((b) => '<li class="bill-row"><span><b>' + escapeHtml(b.name) + '</b><span class="tx-meta">due ' + b.dueDay + ' Nov</span></span><span class="amount expense">' + money(b.amount) + '</span></li>')
    .join('') || '<li>' + emptyState(state.bills.length ? 'All bills are paid. Nice work!' : 'No bills yet. Keep due dates in one place.', '#/bills/add-bill', 'Add a bill') + '</li>';

  const recent = [...state.transactions]
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
    .slice(0, 6)
    .map((t) => txRow(state, t))
    .join('') || '<li>' + emptyState('Your budget book is ready for its first entry.', '#/transactions/add-transaction', 'Add a transaction') + '</li>';

  const goals = state.goals
    .map((g) => {
      const pct = g.target > 0 ? Math.round((g.saved / g.target) * 100) : 0;
      return '<li class="goal-strip-item"><span class="goal-strip-name">' + escapeHtml(g.name) + '</span>' +
        '<span class="goal-strip-num">' + money(g.saved) + ' / ' + money(g.target) + '</span>' +
        progressBar(pct, false) + '<span class="goal-strip-pct">' + pct + '%</span></li>';
    })
    .join('') || '<li>' + emptyState('Give your savings something to work toward.', '#/goals/new-goal', 'Start a goal') + '</li>';

  return (
    '<section class="hero" id="overview"><p class="eyebrow">' + escapeHtml(state.household.month) + ' · ' + escapeHtml(state.household.name) + '</p>' +
    '<h1>' + escapeHtml(month) + ' in one sentence</h1><p class="hero-summary">' + summary + '</p>' +
    '<p class="hero-sub">Budget left: <b class="hero-amount">' + money(left) + '</b> of ' + money(budgetTotal) +
    ' · Daily pace: ' + money(dailyPace) + ' · Month-end estimate: ' + money(projected) + ' — ' +
    (projected <= budgetTotal ? 'inside the plan.' : 'over the plan.') + '</p></section>' + tour +

    '<section class="cards">' +
    '<div class="stat-card"><span class="stat-label">Income</span><span class="stat-value income">' + money(totals.income) + '</span><span class="stat-sub">' + state.transactions.filter((t) => t.kind === 'income').length + ' income entries</span></div>' +
    '<div class="stat-card"><span class="stat-label">Spent</span><span class="stat-value expense">' + money(totals.spent) + '</span><span class="stat-sub">' + state.transactions.filter((t) => t.kind === 'expense').length + ' purchases</span></div>' +
    '<div class="stat-card"><span class="stat-label">Saved</span><span class="stat-value saved">' + money(totals.saved) + '</span><span class="stat-sub">income minus spending</span></div>' +
    '<div class="stat-card"><span class="stat-label">Bills still due</span><span class="stat-value">' + money(unpaidBillsTotal(state)) + '</span><span class="stat-sub">' + unpaidBills(state).length + ' unpaid this month</span></div>' +
    '</section>' +

    '<section class="grid-2 dashboard-charts">' +
    '<div class="card"><h2>Where the money went</h2><canvas id="donut" class="chart" aria-label="Donut chart of spending by category"></canvas>' +
    '<ul class="legend">' + legend + '</ul></div>' +
    '<div class="card"><h2>Twelve months: income vs spent</h2><canvas id="bars" class="chart" aria-label="Bar chart of income and spending for the last twelve months"></canvas>' +
    '<p class="chart-key"><span class="key-dot" style="background:#2e5d43"></span> Income <span class="key-dot" style="background:#c96f3f"></span> Spent</p>' +
    '<p class="muted">' + lightestLine + '</p></div>' +
    '</section>' +

    '<section class="grid-2">' +
    '<div class="card"><h2>Budgets to watch</h2><ul class="watch-list">' + watch + '</ul>' +
    '<p><a class="btn" href="#/budgets">See all budgets →</a></p></div>' +
    '<div class="card" id="bills-due"><h2>Bills due</h2><ul class="bill-list">' + bills + '</ul>' +
    '<p><a class="btn" href="#/bills">Manage bills →</a></p></div>' +
    '</section>' +

    '<section class="grid-2">' +
    '<div class="card"><h2>Recent transactions</h2><ul class="tx-list">' + recent + '</ul>' +
    '<p><a class="btn" href="#/transactions">All transactions →</a></p></div>' +
    '<div class="card"><h2>Savings goals</h2><ul class="goal-strip">' + goals + '</ul>' +
    '<p><a class="btn" href="#/goals">Add funds →</a></p></div>' +
    '</section>'
  );
}

export function renderTransactions(state, filter) {
  const f = filter || { category: 'all', query: '' };
  const options = ['<option value="all">All categories</option>']
    .concat(state.categories.map((c) => '<option value="' + c.id + '"' + (f.category === c.id ? ' selected' : '') + '>' + escapeHtml(c.label) + '</option>'))
    .concat(['<option value="income"' + (f.category === 'income' ? ' selected' : '') + '>Income</option>'])
    .join('');

  const q = (f.query || '').toLowerCase();
  const shown = [...state.transactions]
    .filter((t) => (f.category === 'all' ? true : t.category === f.category))
    .filter((t) => !q || t.note.toLowerCase().includes(q))
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

  const rows = shown.map((t) => txRow(state, t)).join('') || '<li class="empty-note">' + (state.transactions.length
    ? 'Nothing matches those filters. <button class="btn small" data-action="clear-filters">Clear filters</button> or <a href="#/transactions/add-transaction">add a transaction →</a>'
    : 'Your first entry starts the story. <a href="#/transactions/add-transaction">Add a transaction →</a>') + '</li>';
  const inc = round2(shown.filter((t) => t.kind === 'income').reduce((a, t) => a + t.amount, 0));
  const exp = round2(shown.filter((t) => t.kind === 'expense').reduce((a, t) => a + t.amount, 0));

  return (
    '<h1>Transactions</h1><p class="page-intro">Every dollar in and out for November. Add a new one below — it saves on this device and updates every page at once.</p>' +
    '<section class="card" id="add-transaction"><h2>Add a transaction</h2>' +
    '<form id="add-tx-form" class="form-grid">' +
    '<label>Date<input type="date" name="date" value="2026-11-28" required></label>' +
    '<label>Kind<select name="kind"><option value="expense">Expense</option><option value="income">Income</option></select></label>' +
    '<label>Category (expenses only)<select name="category" required>' + state.categories.map((c) => '<option value="' + c.id + '">' + escapeHtml(c.label) + '</option>').join('') + '</select></label>' +
    '<label>Note<input type="text" name="note" placeholder="e.g. Weekly shop — GreenMart" required maxlength="80"></label>' +
    '<label>Amount ($)<input type="number" name="amount" min="0.01" step="0.01" placeholder="0.00" required></label>' +
    '<button class="btn primary" type="submit">Add transaction</button></form></section>' +
    '<section class="card"><h2>Filter</h2><div class="filter-row">' +
    '<label>Category<select id="filter-category">' + options + '</select></label>' +
    '<label>Search notes<input id="filter-query" type="search" placeholder="Search, e.g. GreenMart" value="' + escapeHtml(f.query || '') + '"></label></div>' +
    '<p class="totals-line">Showing ' + shown.length + ' of ' + state.transactions.length + ' · Income <b class="income">' + money(inc) + '</b> · Spent <b class="expense">' + money(exp) + '</b></p>' +
    '<ul class="tx-list">' + rows + '</ul></section>'
  );
}

export function renderBudgets(state) {
  const byCat = spentByCategory(state);
  const total = totalBudget(state);
  const spentTotal = monthTotals(state).spent;
  const cards = state.categories
    .map((c) => {
      const spent = byCat[c.id];
      const pct = c.budget > 0 ? Math.round((spent / c.budget) * 100) : 0;
      const over = spent > c.budget;
      const left = round2(c.budget - spent);
      return '<article class="budget-card"><header><h3>' + escapeHtml(c.label) + '</h3>' +
        '<span class="budget-pct' + (over ? ' over-text' : '') + '">' + pct + '%</span></header>' +
        '<p class="budget-nums">' + money(spent) + ' spent of ' + money(c.budget) + ' · ' + (over ? '<b class="over-text">' + money(-left) + ' over</b>' : money(left) + ' left') + '</p>' +
        progressBar(pct, over) +
        (over ? '<p class="warning">Over budget — slow down here or move money from a quiet category.</p>' : '') +
        '<form class="budget-form" data-category="' + c.id + '"><label>Monthly budget ($)<input type="number" name="budget" min="0" step="1" value="' + c.budget + '" required></label>' +
        '<button class="btn" type="submit">Save</button></form></article>';
    })
    .join('');

  return (
    '<h1>Budgets</h1><p class="page-intro">A plan for every category. November’s total plan is ' + money(total) + ' against ' + money(spentTotal) + ' spent so far — change any budget and the dashboard updates with it.</p>' +
    '<section class="budget-grid">' + cards + '</section>'
  );
}

export function renderGoals(state) {
  const cards = state.goals
    .map((g) => {
      const pct = g.target > 0 ? Math.round((g.saved / g.target) * 100) : 0;
      const left = round2(g.target - g.saved);
      return '<article class="goal-card"><header><h3>' + escapeHtml(g.name) + '</h3><span class="budget-pct">' + pct + '%</span></header>' +
        '<p class="muted">' + escapeHtml(g.note || '') + '</p>' +
        '<p class="budget-nums">' + money(g.saved) + ' saved of ' + money(g.target) + ' · ' + (left > 0 ? money(left) + ' to go' : 'Goal reached!') + '</p>' +
        progressBar(pct, false) +
        '<form class="goal-form" data-goal="' + g.id + '"><label>Add funds ($)<input type="number" name="amount" min="0.01" step="0.01" placeholder="50.00" required></label>' +
        '<button class="btn" type="submit">Add funds</button></form></article>';
    })
    .join('');

  return (
    '<h1>Savings goals</h1><p class="page-intro">Money with a job. Add this month’s savings to a goal, or start a new one — the total saved across goals is ' + money(state.goals.reduce((a, g) => a + g.saved, 0)) + '.</p>' +
    '<section class="budget-grid">' + (cards || emptyState('No goals yet. Start with something you’re looking forward to.', '#/goals/new-goal', 'Create your first goal')) + '</section>' +
    '<section class="card" id="new-goal"><h2>Start a new goal</h2>' +
    '<form id="add-goal-form" class="form-grid">' +
    '<label>Goal name<input type="text" name="name" placeholder="e.g. New sofa" required maxlength="60"></label>' +
    '<label>Target ($)<input type="number" name="target" min="1" step="1" placeholder="1000" required></label>' +
    '<label>Already saved ($)<input type="number" name="saved" min="0" step="1" value="0"></label>' +
    '<label>Note<input type="text" name="note" placeholder="Why this matters" maxlength="120"></label>' +
    '<button class="btn primary" type="submit">Create goal</button></form></section>'
  );
}

export function renderBills(state) {
  const sorted = [...state.bills].sort((a, b) => a.dueDay - b.dueDay);
  const rows = sorted
    .map((b) => '<li class="bill-row big"><span><b>' + escapeHtml(b.name) + '</b><span class="tx-meta">due ' + b.dueDay + ' Nov · ' + (b.paid ? 'paid' : 'unpaid') + '</span></span>' +
      '<span class="bill-actions"><span class="amount ' + (b.paid ? 'income' : 'expense') + '">' + money(b.amount) + '</span>' +
      '<button class="btn small" data-action="toggle-bill" data-id="' + b.id + '">' + (b.paid ? 'Mark unpaid' : 'Mark paid') + '</button></span></li>')
    .join('');
  const unpaid = unpaidBillsTotal(state);

  return (
    '<h1>Bills</h1><p class="page-intro">The month’s recurring bills, in due-date order. ' + unpaidBills(state).length + ' still unpaid, ' + money(unpaid) + ' left to pay.</p>' +
    '<section class="card"><ul class="bill-list">' + (rows || '<li>' + emptyState('No bills yet. Add a recurring bill so its due date is easy to find.', '#/bills/add-bill', 'Add your first bill') + '</li>') + '</ul></section>' +
    '<section class="card" id="add-bill"><h2>Add a bill</h2>' +
    '<form id="add-bill-form" class="form-grid">' +
    '<label>Bill name<input type="text" name="name" placeholder="e.g. Gym membership" required maxlength="60"></label>' +
    '<label>Amount ($)<input type="number" name="amount" min="0.01" step="0.01" placeholder="0.00" required></label>' +
    '<label>Due day of month<input type="number" name="dueDay" min="1" max="31" value="15" required></label>' +
    '<button class="btn primary" type="submit">Add bill</button></form></section>'
  );
}

export function renderReports(state) {
  const totals = monthTotals(state);
  const byCat = spentByCategory(state);
  const rows = state.categories
    .map((c) => ({ c, spent: byCat[c.id], share: totals.spent > 0 ? (byCat[c.id] / totals.spent) * 100 : 0 }))
    .sort((a, b) => b.spent - a.spent)
    .map((r) => '<tr><td><span class="swatch" style="background:' + r.c.color + '"></span>' + escapeHtml(r.c.label) + '</td><td class="num">' + money(r.spent) + '</td><td class="num">' + money(r.c.budget) + '</td><td class="num">' + r.share.toFixed(1) + '%</td></tr>')
    .join('');

  const top = state.categories.reduce((best, c) => (byCat[c.id] > byCat[best.id] ? c : best), state.categories[0]);
  const over = state.categories.filter((c) => byCat[c.id] > c.budget);
  const light = lightestMonths(monthHistory(state));
  const savingsRate = totals.income > 0 ? Math.round((totals.saved / totals.income) * 100) : 0;
  const lightestLine = light[0].month === 'Nov 2026'
    ? '<b>November</b> is the lightest month of the last twelve at ' + money(light[0].spent) + ' spent — ' + money(light[1].spent - light[0].spent) + ' less than ' + light[1].month + '.'
    : '<b>' + light[0].month + '</b> was the lightest month of the last twelve at ' + money(light[0].spent) + ' spent. November’s ' + money(totals.spent) + ' is ' + money(totals.spent - light[0].spent) + ' above it.';

  const insights = [
    totals.spent > 0 && top ? '<b>' + escapeHtml(top.label) + '</b> is the biggest spend at ' + money(byCat[top.id]) + ' — ' + Math.round((byCat[top.id] / totals.spent) * 100) + '% of everything spent.' : 'No spending recorded yet. <a href="#/transactions/add-transaction">Add your first expense →</a>',
    over.length
      ? '<b>' + over.map((c) => escapeHtml(c.label)).join(', ') + '</b> went over budget. Together they are ' + money(over.reduce((a, c) => a + byCat[c.id] - c.budget, 0)) + ' over plan.'
      : 'No category went over budget this month.',
    'You kept <b>' + savingsRate + '%</b> of November’s income — ' + money(totals.saved) + ' saved. The 50/30/20 check above shows how that splits.',
    lightestLine,
    'Groceries run about ' + money(byCat.groceries / 4) + ' a week. A single weekly shop instead of top-ups usually trims 5–10% off the food bill.',
  ].map((s) => '<li>' + s + '</li>').join('');

  const plan = plan503020(state);
  const planRows = [
    { label: 'Needs', rule: 50, amount: plan.needs, pct: plan.needsPct, note: 'Housing, groceries, transport, utilities, health' },
    { label: 'Wants', rule: 30, amount: plan.wants, pct: plan.wantsPct, note: 'Dining out, fun, shopping, subscriptions, learning, grooming, pets' },
    { label: 'Saved', rule: 20, amount: plan.saved, pct: plan.savedPct, note: 'Income minus spending' },
  ].map((r) => '<tr><td><b>' + r.label + '</b><br><span class="muted">' + r.note + '</span></td><td class="num">' + r.rule + '%</td><td class="num">' + money(r.amount) + '</td><td class="num">' + r.pct + '%</td></tr>').join('');
  const planVerdict = (plan.needsPct <= 50 && plan.wantsPct <= 30 && plan.savedPct >= 20)
    ? 'This household already beats the rule: needs take ' + plan.needsPct + '% of income against the rule’s 50%, wants ' + plan.wantsPct + '% against 30%, and ' + plan.savedPct + '% is saved against the rule’s 20%.'
    : 'Against the rule, needs should take about 50% of income, wants about 30%, and savings about 20%. Your split this month is ' + plan.needsPct + '% / ' + plan.wantsPct + '% / ' + plan.savedPct + '%.';

  const defaultCategory = state.categories.find((c) => c.id === 'dining')?.id || state.categories[0]?.id || '';
  const whatIfDefault = whatIf(state, defaultCategory, 100);
  const whatIfOptions = [...state.categories]
    .sort((a, b) => byCat[b.id] - byCat[a.id])
    .map((c) => '<option value="' + c.id + '"' + (c.id === defaultCategory ? ' selected' : '') + '>' + escapeHtml(c.label) + ' — ' + money(byCat[c.id]) + '</option>')
    .join('');

  return (
    '<h1>Reports</h1><p class="page-intro">Twelve months at a glance, and where November’s money actually went.</p>' +
    '<section class="card"><h2>Income vs spent — last twelve months</h2>' +
    '<canvas id="bars" class="chart" aria-label="Bar chart of income and spending for the last twelve months"></canvas>' +
    '<p class="chart-key"><span class="key-dot" style="background:#2e5d43"></span> Income <span class="key-dot" style="background:#c96f3f"></span> Spent</p></section>' +
    '<section class="card" id="plan-check"><h2>The 50/30/20 check</h2>' +
    '<p class="muted">The classic rule: half of after-tax income for needs, 30% for wants, 20% saved. Here is how November actually split.</p>' +
    '<table class="report-table"><thead><tr><th></th><th class="num">Rule</th><th class="num">Actual</th><th class="num">Share</th></tr></thead><tbody>' + planRows + '</tbody></table>' +
    '<p>' + planVerdict + '</p></section>' +
    '<section class="card" id="what-if"><h2>What if I spend less?</h2>' +
    '<p class="muted">Pick a category and a monthly cut. The figures update as you type — nothing is saved, it is just a plan.</p>' +
    '<form class="whatif-form" onsubmit="return false">' +
    '<label>Cut from <select id="whatif-category">' + whatIfOptions + '</select></label>' +
    '<label>Cut by, a month ($) <input id="whatif-cut" type="number" min="0" step="0.01" value="100" aria-describedby="whatif-cap"></label>' +
    '</form><p class="muted" id="whatif-cap">Applied cut: ' + money(whatIfDefault.realCut) + '/month. Capped at this category’s spending.</p>' +
    '<div class="whatif-results" aria-live="polite">' +
    '<div class="stat"><span>Projected spend</span><strong id="whatif-spend">' + money(whatIfDefault.newSpent) + '</strong><span>a month</span></div>' +
    '<div class="stat"><span>Savings rate</span><strong id="whatif-rate">' + whatIfDefault.newRate + '%</strong><span>of income kept</span></div>' +
    '<div class="stat"><span>Worth over a year</span><strong id="whatif-year">' + money(whatIfDefault.yearly) + '</strong><span>saved in 12 months</span></div>' +
    '</div></section>' +
    '<section class="card"><h2>Spending by category — November</h2>' +
    '<table class="report-table"><thead><tr><th>Category</th><th class="num">Spent</th><th class="num">Budget</th><th class="num">Share</th></tr></thead><tbody>' + rows + '</tbody>' +
    '<tfoot><tr><td>Total</td><td class="num">' + money(totals.spent) + '</td><td class="num">' + money(totalBudget(state)) + '</td><td class="num">' + (totals.spent > 0 ? 100 : 0) + '%</td></tr></tfoot></table></section>' +
    '<section class="card"><h2>What this means</h2><ul class="insights">' + insights + '</ul></section>'
  );
}

export function renderSettings(state) {
  const members = state.household.members
    .map((m) => '<li><b>' + escapeHtml(m.name) + '</b> — ' + escapeHtml(m.role) + '</li>')
    .join('');
  return (
    '<h1>Settings</h1><p class="page-intro">Your household, your data. Everything lives in this browser’s local storage — nothing is sent anywhere, and the site works with no network at all.</p>' +
    '<section class="card"><h2>Household</h2>' +
    '<p><b>' + escapeHtml(state.household.name) + '</b> · tracking ' + escapeHtml(state.household.month) + '</p>' +
    '<ul class="member-list">' + members + '</ul></section>' +
    '<section class="card"><h2>Your data</h2>' +
    '<p class="muted">' + state.transactions.length + ' transactions · ' + state.categories.length + ' categories · ' + state.bills.length + ' bills · ' + state.goals.length + ' goals</p>' +
    '<div class="button-row"><button class="btn primary" data-action="export">Download data (JSON)</button>' +
    '<label class="btn file-btn">Import data (JSON)<input type="file" id="import-file" accept="application/json,.json"></label>' +
    '<button class="btn danger" data-action="reset">Reset to demo data</button></div>' +
    '<p class="muted" id="settings-note">Export keeps a backup you can import on another device. Reset restores the original November demo month.</p></section>' +
    '<p><a href="#/dashboard/overview" data-action="show-tour">Show tour →</a> <span class="muted">Reopen the four-step start here guide.</span></p>' +
    '<section class="card"><h2>About Hearth</h2>' +
    '<p>Hearth is a small, offline household budget book: plan the month, write down what you spend, watch the bills, and save toward something. It was built as an original entry for the make.fun household budget bounty — no accounts, no tracking, no network requests.</p></section>'
  );
}
