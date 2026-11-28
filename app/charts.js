// Hearth — hand-rolled canvas charts, no library.
// One job: draw the spending donut and the twelve-month bars, with a text
// fallback drawn on the canvas whenever there is nothing to show.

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

// Donut of spending by category. slices: [{label, value, color}].
// The centre total is the sum of the slices — it always equals total spent.
export function drawDonut(canvas, slices) {
  const total = slices.reduce((a, s) => a + (Number(s.value) || 0), 0);
  if (!slices.length || total <= 0) {
    drawFallback(canvas, 'No spending yet — add a transaction to see the donut.');
    return;
  }
  const { ctx, width, height } = setupCanvas(canvas, 230);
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
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('spent in November', cx, cy + 14);
}

// Grouped bars: income (green) vs spent (terracotta) per month.
// months: [{month, income, spent}]
export function drawBars(canvas, months) {
  if (!months.length) {
    drawFallback(canvas, 'No history yet.');
    return;
  }
  const { ctx, width, height } = setupCanvas(canvas, 210);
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
    ctx.fillStyle = '#6b6257';
    ctx.fillText(m.month.replace(/ \d{4}$/, ''), x0, padT + plotH + 8);
  });
  ctx.strokeStyle = '#d8cfbe';
  ctx.beginPath();
  ctx.moveTo(padL, padT + plotH);
  ctx.lineTo(width - padR, padT + plotH);
  ctx.stroke();
}
