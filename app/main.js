import { loadState, saveState, resetState, round2, newId, todayISO, spentByCategory, money, whatIf } from './store.js';
import { renderDashboard, renderTransactions, renderBudgets, renderGoals, renderBills, renderReports, renderSettings } from './views.js';

function setupCanvas(canvas, heightCss) {
  const dpr = window.devicePixelRatio || 1;
  const width = canvas.clientWidth || canvas.parentElement.clientWidth || 300;
  const height = heightCss;
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  canvas.style.width = width + 'px';
  canvas.style.height = height + 'px';
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, width, height };
}

function drawFallback(canvas, message) {
  const { ctx, width, height } = setupCanvas(canvas, 180);
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#6b6257';
  ctx.font = '15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(message, width / 2, height / 2);
}
function drawDonut(canvas, slices) {
  const total = slices.reduce((a, s) => a + (Number(s.value) || 0), 0);
  if (!slices.length || total <= 0) {
    drawFallback(canvas, 'No spending yet — add a transaction to see the donut.');
    return;
  }
  const { ctx, width, height } = setupCanvas(canvas, 210);
  ctx.clearRect(0, 0, width, height);
  const cx = width / 2;
  const cy = height / 2;
  const outer = Math.min(width, height) / 2 - 14;
  const inner = outer * 0.62;
  let angle = -Math.PI / 2;
  for (const s of slices) {
    const sweep = (Number(s.value) / total) * Math.PI * 2;
    if (sweep <= 0) continue;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, outer, angle, angle + sweep);
    ctx.closePath();
    ctx.fillStyle = s.color;
    ctx.fill();
    angle += sweep;
  }
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  ctx.arc(cx, cy, inner, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#2e2a24';
  ctx.font = '700 22px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('$' + total.toLocaleString('en-US', { maximumFractionDigits: 0 }), cx, cy - 10);
  ctx.fillStyle = '#6b6257';
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText('spent in November', cx, cy + 14);
}
const shortMoney = n => '$' + (n / 1000).toFixed(1) + 'k';

function drawBars(canvas, months) {
  if (!months.length) {
    drawFallback(canvas, 'No history yet.');
    return;
  }
  const { ctx, width, height } = setupCanvas(canvas, 190);
  ctx.clearRect(0, 0, width, height);
  const padL = 8;
  const padR = 8;
  const padT = 14;
  const padB = 26;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const max = Math.max(...months.map((m) => Math.max(m.income, m.spent)), 1);
  const slot = plotW / months.length;
  const barW = Math.min(22, (slot - 14) / 2);
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  months.forEach((m, i) => {
    const x0 = padL + i * slot + slot / 2;
    const incomeH = (m.income / max) * plotH;
    const spentH = (m.spent / max) * plotH;
    ctx.fillStyle = '#2e5d43';
    ctx.fillRect(x0 - barW - 2, padT + plotH - incomeH, barW, incomeH);
    ctx.fillStyle = '#c96f3f';
    ctx.fillRect(x0 + 2, padT + plotH - spentH, barW, spentH);
    if (barW >= 10) {
      ctx.save();
      ctx.translate(x0 + 2 + barW / 2, padT + plotH - 8);
      ctx.rotate(-1.5708);
      ctx.fillStyle = '#fff';
      ctx.font = '10px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(shortMoney(m.spent), 0, 0);
      ctx.restore();
    }
    ctx.fillStyle = '#6b6257';
    ctx.fillText(m.month.replace(/ \d{4}$/, ''), x0, padT + plotH + 8);
  });
  ctx.strokeStyle = '#d8cfbe';
  ctx.beginPath();
  ctx.moveTo(padL, padT + plotH);
  ctx.lineTo(width - padR, padT + plotH);
  ctx.stroke();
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
    a.classList.toggle('active', a.dataset.page === page);
  });
  if (page === 'transactions') app.innerHTML = renderTransactions(state, txFilter);
  else if (page === 'budgets') app.innerHTML = renderBudgets(state);
  else if (page === 'goals') app.innerHTML = renderGoals(state);
  else if (page === 'bills') app.innerHTML = renderBills(state);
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
app.addEventListener('click', (event) => {
  const btn = event.target.closest('[data-action]');
  if (!btn) return;
  const action = btn.dataset.action;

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
function syncWhatIf() {
  const cat = document.getElementById('whatif-category');
  const cut = document.getElementById('whatif-cut');
  const r = whatIf(state, cat.value, parseFloat(cut.value));
  document.getElementById('whatif-spend').textContent = money(r.newSpent);
  document.getElementById('whatif-rate').textContent = r.newRate + '%';
  document.getElementById('whatif-year').textContent = money(r.yearly);
}

app.addEventListener('input', (event) => {
  if (event.target.id === 'whatif-category' || event.target.id === 'whatif-cut') {
    syncWhatIf();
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
  if (event.target.id === 'filter-category') {
    txFilter.category = event.target.value;
    render();
  }
  if (event.target.id === 'whatif-category') syncWhatIf();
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
render();
