import { loadState, saveState, resetState, round2, newId, todayISO, monthHistory, spentByCategory, money, whatIf } from './store.js';
import { TOUR_KEY, renderDashboard, renderTransactions, renderBudgets, renderGoals, renderBills, renderReports, renderSettings } from './views.js';

function positive(value) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.max(0, n) : 0;
}

function setupCanvas(canvas, height) {
  const dpr = window.devicePixelRatio || 1;
  canvas.style.width = '100%';
  canvas.style.height = height + 'px';
  const width = Math.max(1, canvas.clientWidth || canvas.parentElement?.clientWidth || 300);
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, width, height };
}

function drawFallback(canvas, lines) {
  const { ctx, width, height } = setupCanvas(canvas, 168);
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#6b6257';
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  lines.forEach((line, i) => ctx.fillText(line, width / 2, height / 2 + (i - (lines.length - 1) / 2) * 22));
}

function drawDonut(canvas, slices = []) {
  const total = slices.reduce((sum, slice) => sum + positive(slice.value), 0);
  const { ctx, width, height } = setupCanvas(canvas, 192);
  ctx.clearRect(0, 0, width, height);
  const cx = width / 2;
  const cy = height / 2;
  const outer = Math.max(0, Math.min(width, height) / 2 - 6);
  const inner = outer * 0.72;
  let angle = -Math.PI / 2;
  for (const slice of slices) {
    const sweep = total ? positive(slice.value) / total * Math.PI * 2 : 0;
    if (!sweep) continue;
    ctx.beginPath();
    ctx.arc(cx, cy, (outer + inner) / 2, angle, angle + sweep);
    ctx.lineWidth = outer - inner;
    ctx.strokeStyle = slice.color;
    ctx.stroke();
    angle += sweep;
  }
  const label = money(total);
  ctx.fillStyle = '#2e2a24';
  ctx.font = '700 22px Georgia, serif';
  const size = Math.max(13, Math.min(22, Math.floor(22 * (inner * 2 - 12) / ctx.measureText(label).width)));
  ctx.font = `700 ${size}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, cx, cy - 10);
  ctx.fillStyle = '#6b6257';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('spent this month', cx, cy + 14);
  if (!total) ctx.fillText('Add your first expense.', cx, cy + 42);
}

const shortMoney = n => '$' + (n / 1000).toFixed(1) + 'k';

function drawBars(canvas, months = []) {
  const values = months.map((month) => [positive(month.income), positive(month.spent)]);
  const max = Math.max(0, ...values.flat());
  if (!max) {
    drawFallback(canvas, [months.length ? 'No income or spending yet.' : 'No history yet.', 'Your monthly totals appear here.']);
    return;
  }
  const { ctx, width, height } = setupCanvas(canvas, 168);
  ctx.clearRect(0, 0, width, height);
  ctx.font = '13px system-ui, sans-serif';
  const unit = 10 ** Math.floor(Math.log10(max));
  const top = Math.ceil(max / unit * 5) / 5 * unit;
  const ticks = [0, top / 2, top];
  const tickLabels = ticks.map(money);
  const padL = Math.ceil(Math.max(...tickLabels.map((text) => ctx.measureText(text).width))) + 8;
  const padR = 5;
  const padT = 10;
  const plotW = Math.max(0, width - padL - padR);
  const slot = plotW / months.length;
  const labels = months.map((month) => String(month.month).replace(/ \d{4}$/, '').slice(0, 3));
  const stagger = slot < Math.max(...labels.map((text) => ctx.measureText(text).width)) + 4;
  const plotH = height - padT - (stagger ? 46 : 28);
  const baseline = padT + plotH;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ticks.forEach((tick, i) => {
    const y = baseline - tick / top * plotH;
    ctx.fillStyle = '#6b6257';
    ctx.fillText(tickLabels[i], padL - 7, y);
    ctx.strokeStyle = i ? '#e5ddcf' : '#d8cfbe';
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(width - padR, y);
    ctx.stroke();
  });
  const barW = Math.min(18, slot * 0.34);
  const gap = Math.min(3, slot * 0.1);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  values.forEach(([income, spent], i) => {
    const x = padL + (i + 0.5) * slot;
    const incomeH = income / top * plotH;
    const spentH = spent / top * plotH;
    ctx.fillStyle = '#2e5d43';
    ctx.fillRect(x - barW - gap / 2, baseline - incomeH, barW, incomeH);
    ctx.fillStyle = '#c96f3f';
    ctx.fillRect(x + gap / 2, baseline - spentH, barW, spentH);
    if (barW >= 10) {
      ctx.save();
      ctx.font = '10px system-ui, sans-serif';
      const label = shortMoney(spent);
      if (spentH >= ctx.measureText(label).width + 12) {
        ctx.translate(x + gap / 2 + barW / 2, baseline - 6);
        ctx.rotate(-Math.PI / 2);
        ctx.fillStyle = '#fff';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, 0, 0);
      }
      ctx.restore();
    }
    ctx.fillStyle = '#6b6257';
    ctx.fillText(labels[i], x, baseline + 10 + (stagger ? i % 2 * 18 : 0));
  });
}

let state = loadState();
let txFilter = { category: 'all', query: '' };

const app = document.getElementById('app');

function route() {
  const hash = window.location.hash || '#/';
  return hash.replace(/^#\/?/, '').split('/')[0] || 'dashboard';
}

function render() {
  const page = route();
  document.querySelectorAll('.nav-link').forEach((a) => {
    const active = a.dataset.page === page;
    a.classList.toggle('active', active);
    if (active) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  app.dataset.page = page;
  if (page === 'transactions') app.innerHTML = renderTransactions(state, txFilter);
  else if (page === 'budgets') app.innerHTML = renderBudgets(state);
  else if (page === 'goals') app.innerHTML = renderGoals(state);
  else if (page === 'bills') app.innerHTML = renderBills(state);
  else if (page === 'reports') app.innerHTML = renderReports(state);
  else if (page === 'settings') app.innerHTML = renderSettings(state);
  else app.innerHTML = renderDashboard(state);
  drawPageCharts();
  const target = document.getElementById(location.hash.split('/')[2]);
  if (target) {
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
    target.scrollIntoView();
  } else window.scrollTo(0, 0);
}

function drawPageCharts() {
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
  if (bars) drawBars(bars, monthHistory(state));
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

app.addEventListener('click', (event) => {
  const btn = event.target.closest('[data-action]');
  if (!btn) return;
  const action = btn.dataset.action;

  if (action === 'dismiss-tour') {
    localStorage.setItem(TOUR_KEY, '1');
    btn.closest('.tour').remove();
  }
  if (action === 'show-tour') localStorage.removeItem(TOUR_KEY);
  if (action === 'clear-filters') {
    txFilter = { category: 'all', query: '' };
    render();
    document.getElementById('filter-query').focus();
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
      rerender();
      flash('Demo data restored.');
    }
  }
});

app.addEventListener('submit', (event) => {
  event.preventDefault();
  const form = event.target;

  if (form.id === 'add-tx-form') {
    const v = formValues(form);
    const amount = round2(v.amount);
    if (!amount || amount <= 0) return;
    if (v.kind !== 'income' && !state.categories.some((c) => c.id === v.category)) return;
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
function updateWhatIf() {
  const cat = document.getElementById('whatif-category');
  const cut = document.getElementById('whatif-cut');
  const r = whatIf(state, cat.value, parseFloat(cut.value));
  document.getElementById('whatif-spend').textContent = money(r.newSpent);
  document.getElementById('whatif-rate').textContent = r.newRate + '%';
  document.getElementById('whatif-year').textContent = money(r.yearly);
  document.getElementById('whatif-cap').textContent = 'Applied cut: ' + money(r.realCut) + '/month. Capped at this category’s spending.';
}

app.addEventListener('input', (event) => {
  if (event.target.id === 'whatif-category' || event.target.id === 'whatif-cut') {
    updateWhatIf();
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
  if (event.target.name === 'kind') event.target.form.elements.category.disabled = event.target.value === 'income';
  if (event.target.id === 'filter-category') {
    txFilter.category = event.target.value;
    render();
  }
  if (event.target.id === 'whatif-category') updateWhatIf();
});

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
let resizeFrame;
window.addEventListener('resize', () => {
  cancelAnimationFrame(resizeFrame);
  resizeFrame = requestAnimationFrame(drawPageCharts);
});
render();
