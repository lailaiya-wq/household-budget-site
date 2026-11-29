// Hearth — router and event wiring. One job: show the right page for the
// hash route, draw its charts, and make every control do what it says.

import { loadState, saveState, resetState, round2, newId, todayISO, spentByCategory, money } from './store.js';
import { whatIf, payoffPlan } from './plan.js';
import { drawDonut, drawBars } from './charts.js';
import { renderDashboard, renderTransactions, renderBudgets, renderGoals, renderBills, renderReports, renderSettings, planMonthLabel } from './views.js';

let state = loadState();
let txFilter = { category: 'all', query: '' };
let billFilter = 'all';
let plannerMonthly = '500';

const app = document.getElementById('app');

function route() {
  const hash = window.location.hash || '#/';
  return hash.replace(/^#\/?/, '').split('/')[0] || 'dashboard';
}

function render() {
  const page = route();
  document.querySelectorAll('.nav-link').forEach((a) => {
    a.classList.toggle('active', a.dataset.page === page);
  });
  if (page === 'transactions') app.innerHTML = renderTransactions(state, txFilter);
  else if (page === 'budgets') app.innerHTML = renderBudgets(state);
  else if (page === 'goals') app.innerHTML = renderGoals(state, plannerMonthly);
  else if (page === 'bills') app.innerHTML = renderBills(state, billFilter);
  else if (page === 'reports') app.innerHTML = renderReports(state);
  else if (page === 'settings') app.innerHTML = renderSettings(state);
  else app.innerHTML = renderDashboard(state);
  drawPageCharts(page);
  window.scrollTo(0, 0);
}

function drawPageCharts(page) {
  const donut = document.getElementById('donut');
  if (donut) {
    const byCat = spentByCategory(state);
    const slices = state.categories
      .map((c) => ({ label: c.label, value: byCat[c.id], color: c.color }))
      .filter((s) => s.value > 0)
      .sort((a, b) => b.value - a.value);
    drawDonut(donut, slices);
  }
  const bars = document.getElementById('bars');
  if (bars) drawBars(bars, state.history);
}

function rerender() {
  saveState(state);
  render();
}

function formValues(form) {
  const data = new FormData(form);
  const out = {};
  for (const [k, v] of data.entries()) out[k] = String(v).trim();
  return out;
}

// ---- delegated clicks ----
app.addEventListener('click', (event) => {
  const btn = event.target.closest('[data-action]');
  if (!btn) return;
  const action = btn.dataset.action;

  if (action === 'filter-bills') {
    billFilter = btn.dataset.filter;
    render();
  }

  if (action === 'delete-tx') {
    const t = state.transactions.find((x) => x.id === btn.dataset.id);
    state.transactions = state.transactions.filter((x) => x.id !== btn.dataset.id);
    rerender();
    if (t) flash('Deleted: ' + t.note);
  }

  if (action === 'toggle-bill') {
    const bill = state.bills.find((x) => x.id === btn.dataset.id);
    if (bill) {
      bill.paid = !bill.paid;
      rerender();
      flash(bill.name + (bill.paid ? ' marked paid.' : ' marked unpaid.'));
    }
  }

  if (action === 'export') {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'hearth-budget-export.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    flash('Export downloaded.');
  }

  if (action === 'reset') {
    if (window.confirm('Reset everything to the original November demo data?')) {
      state = resetState();
      txFilter = { category: 'all', query: '' };
      billFilter = 'all';
      plannerMonthly = '500';
      rerender();
      flash('Demo data restored.');
    }
  }
});

// ---- delegated form submits ----
app.addEventListener('submit', (event) => {
  event.preventDefault();
  const form = event.target;

  if (form.id === 'add-tx-form') {
    const v = formValues(form);
    const amount = round2(v.amount);
    if (!amount || amount <= 0) return;
    state.transactions.push({
      id: newId('t'),
      date: v.date || todayISO(),
      kind: v.kind === 'income' ? 'income' : 'expense',
      category: v.kind === 'income' ? 'income' : v.category,
      note: v.note || 'Untitled',
      amount,
    });
    rerender();
    flash('Transaction added: ' + v.note + ' — ' + money(amount));
  }

  if (form.classList.contains('budget-form')) {
    const v = formValues(form);
    const cat = state.categories.find((c) => c.id === form.dataset.category);
    if (cat) {
      cat.budget = Math.max(0, round2(v.budget));
      rerender();
      flash(cat.label + ' budget set to ' + money(cat.budget) + '.');
    }
  }

  if (form.classList.contains('goal-form')) {
    const v = formValues(form);
    const goal = state.goals.find((g) => g.id === form.dataset.goal);
    const amount = round2(v.amount);
    if (goal && amount > 0) {
      goal.saved = round2(goal.saved + amount);
      rerender();
      flash(money(amount) + ' added to ' + goal.name + '.');
    }
  }

  if (form.id === 'add-goal-form') {
    const v = formValues(form);
    const target = round2(v.target);
    if (!target || target <= 0) return;
    state.goals.push({
      id: newId('g'),
      name: v.name || 'New goal',
      saved: Math.max(0, round2(v.saved)),
      target,
      targetDate: v.targetDate || '',
      note: v.note || '',
    });
    rerender();
    flash('Goal created: ' + v.name);
  }

  if (form.id === 'add-bill-form') {
    const v = formValues(form);
    const amount = round2(v.amount);
    if (!amount || amount <= 0) return;
    state.bills.push({
      id: newId('b'),
      name: v.name || 'New bill',
      amount,
      dueDay: Math.min(31, Math.max(1, Number(v.dueDay) || 15)),
      paid: false,
    });
    rerender();
    flash('Bill added: ' + v.name);
  }
});

// ---- delegated filter inputs ----
app.addEventListener('input', (event) => {
  if (event.target.id === 'planner-monthly') {
    plannerMonthly = event.target.value;
    for (const p of payoffPlan(state, plannerMonthly)) {
      const row = document.querySelector('[data-payoff-goal="' + CSS.escape(p.goal.id) + '"]');
      if (!row) continue;
      row.querySelector('[data-payoff-months]').textContent = p.monthsToFinish === null
        ? '—' : p.monthsToFinish.toLocaleString('en-US', { maximumFractionDigits: 2 });
      row.querySelector('[data-payoff-finish]').textContent = planMonthLabel(p.finishDate);
    }
    document.getElementById('planner-warning').textContent = Number(plannerMonthly) > 0
      ? '' : 'Enter a monthly amount above $0 to see finish dates.';
    return;
  }
  // What-if calculator: update the three result figures as the user types,
  // without re-rendering the page (so the input keeps focus).
  if (event.target.id === 'whatif-category' || event.target.id === 'whatif-cut') {
    const cat = document.getElementById('whatif-category');
    const cut = document.getElementById('whatif-cut');
    const r = whatIf(state, cat.value, parseFloat(cut.value));
    const spend = document.getElementById('whatif-spend');
    const rate = document.getElementById('whatif-rate');
    const year = document.getElementById('whatif-year');
    if (spend) spend.textContent = money(r.newSpent);
    if (rate) rate.textContent = r.newRate + '%';
    if (year) year.textContent = money(r.yearly);
    return;
  }
  if (event.target.id === 'filter-query') {
    txFilter.query = event.target.value;
    const pos = event.target.selectionStart;
    render();
    const again = document.getElementById('filter-query');
    if (again) {
      again.focus();
      again.setSelectionRange(pos, pos);
    }
  }
  if (event.target.id === 'import-file') {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed || !Array.isArray(parsed.transactions) || !Array.isArray(parsed.categories)) {
          throw new Error('bad shape');
        }
        state = parsed;
        txFilter = { category: 'all', query: '' };
        rerender();
        flash('Data imported.');
      } catch (err) {
        flash('That file is not Hearth data — nothing was changed.');
      }
    };
    reader.readAsText(file);
  }
});

app.addEventListener('change', (event) => {
  if (event.target.matches('[data-goal-date]')) {
    const goal = state.goals.find((g) => g.id === event.target.dataset.goalDate);
    if (goal && event.target.validity.valid) {
      goal.targetDate = event.target.value;
      rerender();
      flash(goal.name + ' target date saved.');
    }
    return;
  }
  if (event.target.id === 'filter-category') {
    txFilter.category = event.target.value;
    render();
  }
  if (event.target.id === 'whatif-category') {
    const cut = document.getElementById('whatif-cut');
    const r = whatIf(state, event.target.value, parseFloat(cut.value));
    const spend = document.getElementById('whatif-spend');
    const rate = document.getElementById('whatif-rate');
    const year = document.getElementById('whatif-year');
    if (spend) spend.textContent = money(r.newSpent);
    if (rate) rate.textContent = r.newRate + '%';
    if (year) year.textContent = money(r.yearly);
  }
});

// ---- toast ----
let toastTimer = null;
function flash(message) {
  let toast = document.getElementById('toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'toast';
    toast.setAttribute('role', 'status');
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
}

window.addEventListener('hashchange', render);
render();
