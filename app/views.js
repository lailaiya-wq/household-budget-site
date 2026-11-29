// Hearth — one render function per page. Each returns an HTML string for
// #app; main.js inserts it and draws the charts. Nothing here touches the
// network or the DOM beyond building markup.

import { money, moneyShort, prettyDate, round2, monthTotals, spentByCategory, totalBudget, unpaidBills, unpaidBillsTotal, escapeHtml } from './store.js';
import { plan503020, whatIf, lightestMonths, billUrgency, goalMonthlyNeeded, payoffPlan, personSplit, weeklySpend, unusualSpend } from './plan.js';

const DEMO_DAY = 28; // demo month is "on" 28 November 2026
const DEMO_DATE = '2026-11-' + DEMO_DAY;

export function planMonthLabel(iso) {
  if (!iso) return 'Set a monthly amount';
  return new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(iso + 'T00:00:00Z'));
}

function billBadge(bill) {
  const urgency = billUrgency(bill, DEMO_DAY);
  const cls = urgency === 'Overdue' ? 'overdue' : urgency === 'Paid' ? 'paid' : 'due-soon';
  return '<span class="urgency-badge ' + cls + '">' + urgency + '</span>';
}

function billDueLabel(bill) {
  return !bill.paid && bill.dueDay === DEMO_DAY ? 'due today · ' + DEMO_DAY + ' Nov' : 'due ' + bill.dueDay + ' Nov';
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

// ---------------- Dashboard ----------------
export function renderDashboard(state) {
  const totals = monthTotals(state);
  const byCat = spentByCategory(state);
  const budgetTotal = totalBudget(state);
  const left = round2(budgetTotal - totals.spent);
  const dailyPace = round2(totals.spent / DEMO_DAY);
  const projected = round2(dailyPace * 30);
  const savingsRate = totals.income > 0 ? Math.round((totals.saved / totals.income) * 100) : 0;
  const lightest = lightestMonths(state.history);
  const lightestLine = lightest[0].month === 'Nov 2026'
    ? 'November is the lightest spending month of the last twelve — ' + money(lightest[1].spent - totals.spent) + ' less than ' + lightest[1].month.replace(' 2026', '') + '.'
    : lightest[0].month.replace(' 2026', '') + ' was the lightest month of the last twelve at ' + money(lightest[0].spent) + ' spent. November’s ' + money(totals.spent) + ' is ' + money(totals.spent - lightest[0].spent) + ' above it.';

  const slices = state.categories
    .map((c) => ({ label: c.label, value: byCat[c.id], color: c.color }))
    .filter((s) => s.value > 0)
    .sort((a, b) => b.value - a.value);

  const legend = slices
    .map((s) => {
      const share = Math.round((s.value / totals.spent) * 100);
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
    .sort((a, b) => Number(billUrgency(b, DEMO_DAY) === 'Overdue') - Number(billUrgency(a, DEMO_DAY) === 'Overdue') || a.dueDay - b.dueDay)
    .map((b) => '<li class="bill-row' + (billUrgency(b, DEMO_DAY) === 'Overdue' ? ' is-overdue' : '') + '"><span><b>' + escapeHtml(b.name) + '</b><span class="tx-meta">' + billDueLabel(b) + '</span>' + billBadge(b) + '</span><span class="amount expense">' + money(b.amount) + '</span></li>')
    .join('') || '<li class="empty-note">All bills are paid for November. Nice work.</li>';

  const recent = [...state.transactions]
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
    .slice(0, 6)
    .map((t) => txRow(state, t))
    .join('');

  const goals = state.goals
    .map((g) => {
      const pct = g.target > 0 ? Math.round((g.saved / g.target) * 100) : 0;
      return '<li class="goal-strip-item"><span class="goal-strip-name">' + escapeHtml(g.name) + '</span>' +
        '<span class="goal-strip-num">' + money(g.saved) + ' / ' + money(g.target) + '</span>' +
        progressBar(pct, false) + '<span class="goal-strip-pct">' + pct + '%</span></li>';
    })
    .join('');

  return (
    '<section class="hero"><div><p class="eyebrow">' + escapeHtml(state.household.month) + ' · ' + escapeHtml(state.household.name) + '</p>' +
    '<h1>Left to spend: <span class="hero-amount">' + money(left) + '</span></h1>' +
    '<p class="hero-sub">You have spent ' + money(totals.spent) + ' of your ' + money(budgetTotal) + ' November budget. ' +
    'At today’s pace of ' + money(dailyPace) + ' a day you would finish the month near ' + money(projected) + ' — ' +
    (projected <= budgetTotal ? 'inside the plan.' : 'a little over the plan.') + '</p></div>' +
    '<div class="hero-side"><span class="hero-label">Savings rate</span><span class="hero-big">' + savingsRate + '%</span>' +
    '<span class="hero-label">of income kept this month</span></div></section>' +

    '<section class="cards">' +
    '<div class="stat-card"><span class="stat-label">Income</span><span class="stat-value income">' + money(totals.income) + '</span><span class="stat-sub">2 salaries + freelance</span></div>' +
    '<div class="stat-card"><span class="stat-label">Spent</span><span class="stat-value expense">' + money(totals.spent) + '</span><span class="stat-sub">' + state.transactions.filter((t) => t.kind === 'expense').length + ' purchases</span></div>' +
    '<div class="stat-card"><span class="stat-label">Saved</span><span class="stat-value saved">' + money(totals.saved) + '</span><span class="stat-sub">moved to goals &amp; buffer</span></div>' +
    '<div class="stat-card"><span class="stat-label">Bills still due</span><span class="stat-value">' + money(unpaidBillsTotal(state)) + '</span><span class="stat-sub">' + unpaidBills(state).length + ' unpaid this month</span></div>' +
    '</section>' +

    '<section class="grid-2">' +
    '<div class="card"><h2>Where the money went</h2><canvas id="donut" class="chart" aria-label="Donut chart of spending by category"></canvas>' +
    '<ul class="legend">' + legend + '</ul></div>' +
    '<div class="card"><h2>Twelve months: income vs spent</h2><canvas id="bars" class="chart" aria-label="Bar chart of income and spending for the last twelve months"></canvas>' +
    '<p class="chart-key"><span class="key-dot" style="background:#2e5d43"></span> Income <span class="key-dot" style="background:#c96f3f"></span> Spent</p>' +
    '<p class="muted">' + lightestLine + '</p></div>' +
    '</section>' +

    '<section class="grid-2">' +
    '<div class="card"><h2>Budgets to watch</h2><ul class="watch-list">' + watch + '</ul>' +
    '<p><a class="btn" href="#/budgets">See all budgets →</a></p></div>' +
    '<div class="card"><h2>Upcoming bills</h2><ul class="bill-list">' + bills + '</ul>' +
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

// ---------------- Transactions ----------------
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

  const rows = shown.map((t) => txRow(state, t)).join('') || '<li class="empty-note">Nothing matches — try another category or search.</li>';
  const inc = round2(shown.filter((t) => t.kind === 'income').reduce((a, t) => a + t.amount, 0));
  const exp = round2(shown.filter((t) => t.kind === 'expense').reduce((a, t) => a + t.amount, 0));

  return (
    '<h1>Transactions</h1><p class="page-intro">Every dollar in and out for November. Add a new one below — it saves on this device and updates every page at once.</p>' +
    '<section class="card"><h2>Add a transaction</h2>' +
    '<form id="add-tx-form" class="form-grid">' +
    '<label>Date<input type="date" name="date" value="2026-11-28" required></label>' +
    '<label>Kind<select name="kind"><option value="expense">Expense</option><option value="income">Income</option></select></label>' +
    '<label>Category<select name="category">' + state.categories.map((c) => '<option value="' + c.id + '">' + escapeHtml(c.label) + '</option>').join('') + '<option value="income">Income</option></select></label>' +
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

// ---------------- Budgets ----------------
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

// ---------------- Goals ----------------
export function renderGoals(state, monthlyAmount = 500) {
  const payoffRows = payoffPlan(state, monthlyAmount, DEMO_DATE)
    .map((p) => '<tr data-payoff-goal="' + escapeHtml(p.goal.id) + '"><th scope="row">' + escapeHtml(p.goal.name) + '</th>' +
      '<td class="num">' + money(p.remaining) + '</td><td class="num" data-payoff-months>' +
      (p.monthsToFinish === null ? '—' : p.monthsToFinish.toLocaleString('en-US', { maximumFractionDigits: 2 })) +
      '</td><td data-payoff-finish>' + planMonthLabel(p.finishDate) + '</td></tr>')
    .join('') || '<tr><td colspan="4" class="empty-note">Create a goal to start planning.</td></tr>';
  const cards = state.goals
    .map((g) => {
      const pct = g.target > 0 ? Math.round((g.saved / g.target) * 100) : 0;
      const needed = goalMonthlyNeeded(g, DEMO_DATE);
      const dateNote = needed.datePassed ? 'date passed — set a new date'
        : needed.monthsLeft === null ? 'Set a target date to see your monthly plan.'
        : needed.monthsLeft + (needed.monthsLeft === 1 ? ' month' : ' months') + ' left from Nov 2026 · ' + money(needed.monthlyNeeded) + ' a month needed';
      return '<article class="goal-card" data-goal-card="' + escapeHtml(g.id) + '"><header><h3>' + escapeHtml(g.name) + '</h3><span class="budget-pct">' + pct + '%</span></header>' +
        '<p class="muted">' + escapeHtml(g.note || '') + '</p>' +
        '<p class="budget-nums">' + money(g.saved) + ' saved of ' + money(g.target) + ' · ' + (needed.remaining > 0 ? money(needed.remaining) + ' to go' : 'Goal reached!') + '</p>' +
        progressBar(pct, false) +
        '<label class="goal-date">Target date<input type="date" data-goal-date="' + escapeHtml(g.id) + '" value="' + escapeHtml(g.targetDate || '') + '"></label>' +
        '<p class="goal-plan' + (needed.datePassed ? ' over-text' : '') + '">' + dateNote + '</p>' +
        '<form class="goal-form" data-goal="' + g.id + '"><label>Add funds ($)<input type="number" name="amount" min="0.01" step="0.01" placeholder="50.00" required></label>' +
        '<button class="btn" type="submit">Add funds</button></form></article>';
    })
    .join('');

  return (
    '<h1>Savings goals</h1><p class="page-intro">Money with a job. Add this month’s savings to a goal, or start a new one — the total saved across goals is ' + money(state.goals.reduce((a, g) => a + g.saved, 0)) + '.</p>' +
    '<section class="card goal-planner"><h2>A plan for every goal</h2>' +
    '<label class="planner-label" for="planner-monthly">I can set aside <span class="planner-amount">$<input id="planner-monthly" type="number" min="0" step="0.01" value="' + escapeHtml(monthlyAmount) + '" aria-describedby="planner-note"></span> a month</label>' +
    '<p class="muted" id="planner-note">Fund the earliest target first, then the next. Months to finish include the goals ahead of each one. First contribution: Dec 2026; finish dates round up to a full monthly contribution.</p>' +
    '<div class="table-scroll"><table class="report-table payoff-table"><thead><tr><th scope="col">Goal · target-date order</th><th class="num" scope="col">Remaining</th><th class="num" scope="col">Months to finish</th><th scope="col">Finish</th></tr></thead><tbody>' + payoffRows + '</tbody></table></div>' +
    '<p class="muted planner-warning" id="planner-warning" role="status">' + (Number(monthlyAmount) > 0 ? '' : 'Enter a monthly amount above $0 to see finish dates.') + '</p></section>' +
    '<section class="budget-grid">' + cards + '</section>' +
    '<section class="card"><h2>Start a new goal</h2>' +
    '<form id="add-goal-form" class="form-grid">' +
    '<label>Goal name<input type="text" name="name" placeholder="e.g. New sofa" required maxlength="60"></label>' +
    '<label>Target ($)<input type="number" name="target" min="1" step="1" placeholder="1000" required></label>' +
    '<label>Already saved ($)<input type="number" name="saved" min="0" step="1" value="0"></label>' +
    '<label>Target date<input type="date" name="targetDate"></label>' +
    '<label>Note<input type="text" name="note" placeholder="Why this matters" maxlength="120"></label>' +
    '<button class="btn primary" type="submit">Create goal</button></form></section>'
  );
}

// ---------------- Bills ----------------
export function renderBills(state, filter = 'all') {
  const groups = {
    all: state.bills,
    unpaid: state.bills.filter((b) => !b.paid),
    paid: state.bills.filter((b) => b.paid),
    overdue: state.bills.filter((b) => billUrgency(b, DEMO_DAY) === 'Overdue'),
  };
  const summary = [
    { key: 'paid', label: 'Paid' }, { key: 'unpaid', label: 'Unpaid' }, { key: 'overdue', label: 'Overdue' },
  ].map((group) => '<div class="bill-summary-item' + (group.key === 'overdue' ? ' overdue' : '') + '"><span>' + group.label + '</span><strong>' +
    money(groups[group.key].reduce((sum, b) => sum + Number(b.amount), 0)) + '</strong><span>' + groups[group.key].length +
    (groups[group.key].length === 1 ? ' bill' : ' bills') + '</span></div>').join('');
  const chips = [['all', 'All'], ['unpaid', 'Unpaid'], ['paid', 'Paid'], ['overdue', 'Overdue']]
    .map(([key, label]) => '<button type="button" class="btn small filter-chip' + (filter === key ? ' active' : '') + '" data-action="filter-bills" data-filter="' + key + '" aria-pressed="' + (filter === key) + '">' + label + ' <span>' + groups[key].length + '</span></button>').join('');
  const sorted = [...(groups[filter] || groups.all)].sort((a, b) => a.dueDay - b.dueDay);
  const rows = sorted
    .map((b) => '<li class="bill-row big' + (billUrgency(b, DEMO_DAY) === 'Overdue' ? ' is-overdue' : '') + '" data-bill="' + escapeHtml(b.id) + '"><span><b>' + escapeHtml(b.name) + '</b><span class="tx-meta">' + billDueLabel(b) + ' · ' + (b.paid ? 'paid' : 'unpaid') + '</span>' + billBadge(b) + '</span>' +
      '<span class="bill-actions"><span class="amount ' + (b.paid ? 'income' : 'expense') + '">' + money(b.amount) + '</span>' +
      '<button class="btn small" data-action="toggle-bill" data-id="' + b.id + '">' + (b.paid ? 'Mark unpaid' : 'Mark paid') + '</button></span></li>')
    .join('') || '<li class="empty-note">No ' + (filter === 'all' ? '' : filter + ' ') + 'bills to show.</li>';

  return (
    '<h1>Bills</h1><p class="page-intro">The month’s recurring bills, in due-date order. As of ' + DEMO_DAY + ' Nov 2026: ' + groups.unpaid.length + ' still unpaid, ' + money(unpaidBillsTotal(state)) + ' left to pay. Overdue is included in unpaid.</p>' +
    '<section class="bill-summary" aria-label="Bill totals">' + summary + '</section>' +
    '<section class="card"><div class="bill-filters" role="group" aria-label="Filter bills">' + chips + '</div><ul class="bill-list">' + rows + '</ul></section>' +
    '<section class="card"><h2>Add a bill</h2>' +
    '<form id="add-bill-form" class="form-grid">' +
    '<label>Bill name<input type="text" name="name" placeholder="e.g. Gym membership" required maxlength="60"></label>' +
    '<label>Amount ($)<input type="number" name="amount" min="0.01" step="0.01" placeholder="0.00" required></label>' +
    '<label>Due day of month<input type="number" name="dueDay" min="1" max="31" value="15" required></label>' +
    '<button class="btn primary" type="submit">Add bill</button></form></section>'
  );
}

// ---------------- Reports ----------------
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
  const light = lightestMonths(state.history);
  const savingsRate = totals.income > 0 ? Math.round((totals.saved / totals.income) * 100) : 0;
  const lightestLine = light[0].month === 'Nov 2026'
    ? '<b>November</b> is the lightest month of the last twelve at ' + money(light[0].spent) + ' spent — ' + money(light[1].spent - light[0].spent) + ' less than ' + light[1].month + '.'
    : '<b>' + light[0].month + '</b> was the lightest month of the last twelve at ' + money(light[0].spent) + ' spent. November’s ' + money(totals.spent) + ' is ' + money(totals.spent - light[0].spent) + ' above it.';

  const insights = [
    '<b>' + escapeHtml(top.label) + '</b> is the biggest spend at ' + money(byCat[top.id]) + ' — ' + Math.round((byCat[top.id] / totals.spent) * 100) + '% of everything spent.',
    over.length
      ? '<b>' + over.map((c) => escapeHtml(c.label)).join(', ') + '</b> went over budget. Together they are ' + money(over.reduce((a, c) => a + byCat[c.id] - c.budget, 0)) + ' over plan.'
      : 'No category went over budget this month.',
    'You kept <b>' + savingsRate + '%</b> of November’s income — ' + money(totals.saved) + ' saved. The 50/30/20 check above shows how that splits.',
    lightestLine,
    'Groceries run about ' + money(byCat.groceries / 4) + ' a week. A single weekly shop instead of top-ups usually trims 5–10% off the food bill.',
  ].map((s) => '<li>' + s + '</li>').join('');

  // ---- 50/30/20 check + what-if calculator ----
  const plan = plan503020(state);
  const planRows = [
    { label: 'Needs', rule: 50, amount: plan.needs, pct: plan.needsPct, note: 'Housing, groceries, transport, utilities, health' },
    { label: 'Wants', rule: 30, amount: plan.wants, pct: plan.wantsPct, note: 'Dining out, fun, shopping, subscriptions, learning, grooming, pets' },
    { label: 'Saved', rule: 20, amount: plan.saved, pct: plan.savedPct, note: 'Moved to goals and buffer' },
  ].map((r) => '<tr><td><b>' + r.label + '</b><br><span class="muted">' + r.note + '</span></td><td class="num">' + r.rule + '%</td><td class="num">' + money(r.amount) + '</td><td class="num">' + r.pct + '%</td></tr>').join('');
  const planVerdict = (plan.needsPct <= 50 && plan.wantsPct <= 30 && plan.savedPct >= 20)
    ? 'This household already beats the rule: needs take ' + plan.needsPct + '% of income against the rule’s 50%, wants ' + plan.wantsPct + '% against 30%, and ' + plan.savedPct + '% is saved against the rule’s 20%.'
    : 'Against the rule, needs should take about 50% of income, wants about 30%, and savings about 20%. Your split this month is ' + plan.needsPct + '% / ' + plan.wantsPct + '% / ' + plan.savedPct + '%.';

  const whatIfDefault = whatIf(state, 'dining', 100);
  const whatIfOptions = state.categories
    .filter((c) => byCat[c.id] > 0)
    .sort((a, b) => byCat[b.id] - byCat[a.id])
    .map((c) => '<option value="' + c.id + '"' + (c.id === 'dining' ? ' selected' : '') + '>' + escapeHtml(c.label) + ' — ' + money(byCat[c.id]) + '</option>')
    .join('');

  const people = personSplit(state).map((p) => '<tr><th scope="row">' + escapeHtml(p.person) + '</th><td class="num">' + money(p.income) + '</td><td class="num">' + money(p.spent) + '</td><td class="num">' + p.count + '</td><td class="num">' + p.share.toFixed(1) + '%</td></tr>').join('');
  const weeks = weeklySpend(state).map((w) => '<li class="week-row' + (w.biggest ? ' biggest' : '') + '"><div><span>' + w.label + (w.biggest ? ' <b class="week-tag">Biggest week</b>' : '') + '</span><span>' + money(w.spent) + ' <span class="muted">· ' + w.share.toFixed(1) + '%</span></span></div>' + progressBar(w.share, false) + '</li>').join('');
  const unusual = unusualSpend(state);
  const unusualRows = unusual.categories.map((r) => '<tr' + (r.flagged ? ' class="unusual-flag"' : '') + '><th scope="row">' + escapeHtml(r.category.label) + '</th>' +
    '<td>' + (r.transaction ? escapeHtml(r.transaction.note) + '<span class="tx-meta">' + prettyDate(r.transaction.date) + '</span>' : 'No spending') + '</td>' +
    '<td class="num">' + money(r.transaction ? r.transaction.amount : 0) + '</td><td class="num">' + money(r.total) + '</td><td class="num">' + r.share.toFixed(1) + '%</td>' +
    '<td>' + (r.flagged ? '<span class="spend-flag">Flagged</span>' : '—') + '</td></tr>').join('');
  const largest = unusual.largest.map((t) => '<li><span><b>' + escapeHtml(t.note) + '</b><span class="tx-meta">' + prettyDate(t.date) + ' · ' + escapeHtml(categoryLabel(state, t.category)) + '</span></span><strong class="amount expense">' + money(t.amount) + '</strong></li>').join('') || '<li class="empty-note">No purchases yet.</li>';

  return (
    '<h1>Reports</h1><p class="page-intro">Twelve months at a glance, and where November’s money actually went.</p>' +
    '<section class="card"><h2>Income vs spent — last twelve months</h2>' +
    '<canvas id="bars" class="chart" aria-label="Bar chart of income and spending for the last twelve months"></canvas>' +
    '<p class="chart-key"><span class="key-dot" style="background:#2e5d43"></span> Income <span class="key-dot" style="background:#c96f3f"></span> Spent</p></section>' +
    '<section class="card"><h2>The 50/30/20 check</h2>' +
    '<p class="muted">The classic rule: half of after-tax income for needs, 30% for wants, 20% saved. Here is how November actually split.</p>' +
    '<div class="table-scroll"><table class="report-table"><thead><tr><th></th><th class="num">Rule</th><th class="num">Actual</th><th class="num">Share</th></tr></thead><tbody>' + planRows + '</tbody></table></div>' +
    '<p>' + planVerdict + '</p><p class="muted source-note">Rule from Elizabeth Warren &amp; Amelia Warren Tyagi, All Your Worth (2005).</p></section>' +
    '<section class="card"><h2>What if I spend less?</h2>' +
    '<p class="muted">Pick a category and a monthly cut. The figures update as you type — nothing is saved, it is just a plan.</p>' +
    '<form class="whatif-form" onsubmit="return false">' +
    '<label>Cut from <select id="whatif-category">' + whatIfOptions + '</select></label>' +
    '<label>Cut by, a month ($) <input id="whatif-cut" type="number" min="0" step="1" value="100"></label>' +
    '</form>' +
    '<div class="whatif-results">' +
    '<div class="stat"><span>Projected spend</span><strong id="whatif-spend">' + money(whatIfDefault.newSpent) + '</strong><span>a month</span></div>' +
    '<div class="stat"><span>Savings rate</span><strong id="whatif-rate">' + whatIfDefault.newRate + '%</strong><span>of income kept</span></div>' +
    '<div class="stat"><span>Worth over a year</span><strong id="whatif-year">' + money(whatIfDefault.yearly) + '</strong><span>saved in 12 months</span></div>' +
    '</div></section>' +
    '<section class="card"><h2>Who spent what</h2>' +
    '<p class="muted">Assigned to the first name in each note (Ana, Ben, Milo or Biscuit), case-insensitive; no name means Shared household. Counts include income.</p>' +
    '<div class="table-scroll"><table class="report-table person-table"><thead><tr><th scope="col">Person</th><th class="num" scope="col">Income</th><th class="num" scope="col">Spent</th><th class="num" scope="col">Transactions</th><th class="num" scope="col">Spending share</th></tr></thead><tbody>' + people + '</tbody>' +
    '<tfoot><tr><th scope="row">Total</th><td class="num">' + money(totals.income) + '</td><td class="num">' + money(totals.spent) + '</td><td class="num">' + state.transactions.length + '</td><td class="num">' + (totals.spent > 0 ? '100%' : '0%') + '</td></tr></tfoot></table></div></section>' +
    '<section class="card"><h2>November week by week</h2><p class="muted">Expense totals and share of November spending.</p><ul class="week-list">' + weeks + '</ul></section>' +
    '<section class="card"><h2>Unusual spending</h2><p class="muted">Each category’s largest purchase. Flagged when one transaction is at least 40% of the category total and at least $50.</p>' +
    '<div class="table-scroll"><table class="report-table unusual-table"><thead><tr><th scope="col">Category</th><th scope="col">Largest transaction</th><th class="num" scope="col">Amount</th><th class="num" scope="col">Category total</th><th class="num" scope="col">Share</th><th scope="col">Flag</th></tr></thead><tbody>' + unusualRows + '</tbody></table></div>' +
    '<h3 class="purchases-title">Three largest purchases</h3><ol class="largest-purchases">' + largest + '</ol></section>' +
    '<section class="card"><h2>Spending by category — November</h2>' +
    '<div class="table-scroll"><table class="report-table"><thead><tr><th>Category</th><th class="num">Spent</th><th class="num">Budget</th><th class="num">Share</th></tr></thead><tbody>' + rows + '</tbody>' +
    '<tfoot><tr><td>Total</td><td class="num">' + money(totals.spent) + '</td><td class="num">' + money(totalBudget(state)) + '</td><td class="num">100%</td></tr></tfoot></table></div></section>' +
    '<section class="card"><h2>What this means</h2><ul class="insights">' + insights + '</ul></section>'
  );
}

// ---------------- Settings ----------------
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
    '<label class="btn file-btn">Import data (JSON)<input type="file" id="import-file" accept="application/json,.json" hidden></label>' +
    '<button class="btn danger" data-action="reset">Reset to demo data</button></div>' +
    '<p class="muted" id="settings-note">Export keeps a backup you can import on another device. Reset restores the original November demo month.</p></section>' +
    '<section class="card"><h2>About Hearth</h2>' +
    '<p>Hearth is a small, offline household budget book: plan the month, write down what you spend, watch the bills, and save toward something. It was built as an original entry for the make.fun household budget bounty — no accounts, no tracking, no network requests.</p></section>'
  );
}
