// Hearth canvas charts.
import { money } from './store.js';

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
  const { ctx, width, height } = setupCanvas(canvas, 200);
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#6b6257';
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  lines.forEach((line, i) => ctx.fillText(line, width / 2, height / 2 + (i - (lines.length - 1) / 2) * 22));
}

export function drawDonut(canvas, slices = []) {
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

export function drawBars(canvas, months = []) {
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
    ctx.fillStyle = '#6b6257';
    ctx.fillText(labels[i], x, baseline + 10 + (stagger ? i % 2 * 18 : 0));
  });
}
