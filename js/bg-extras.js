const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const cv = document.createElement("canvas");
cv.setAttribute("aria-hidden", "true");
cv.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:0";
document.body.prepend(cv);
const ctx = cv.getContext("2d");
let W, H;
function resize() {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  W = innerWidth; H = innerHeight;
  cv.width = W * dpr; cv.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
resize();
addEventListener("resize", resize);

const rnd = (a, b) => a + Math.random() * (b - a);
const COLORS = ["56,189,248", "96,165,250", "45,212,191"];
const pick = () => COLORS[Math.floor(Math.random() * COLORS.length)];
const FONT = getComputedStyle(document.body).fontFamily || "sans-serif";

// الاسم كبطاقة هوية أمنية
const hex = (n) => Array.from({ length: n }, () => "0123456789abcdef"[Math.floor(Math.random() * 16)]).join("");
const cards = [
  { t: "م. محمد أشرف", dir: "rtl", s: 26, pool: "ابتثجحخدذرزسشصضطظعغفقكلمنهوي0123456789" },
  { t: "ENG. MOHAMED ASHRAF", dir: "ltr", s: 20, pool: "ABCDEF0123456789#$%&@" },
].map((n, i) => ({
  ...n, x: rnd(0, W), y: rnd(0, H), vx: rnd(0.15, 0.28) * (i ? -1 : 1), vy: rnd(-0.08, 0.08),
  phase: rnd(0, 9000), hash: hex(16), scr: [], last: 0, w: 0,
}));

// رموز أمن وذكاء
const TOKENS = ["{ }", "</>", "AES-256", "SHA-256", "TLS 1.3", "0xFF", "10110", "AI", "LLM", "JWT", "RSA", "SQL", "$ sudo", "GPT", "ML", "::1"];
const tokens = TOKENS.map((t) => ({
  t, x: rnd(0, W), y: rnd(0, H), vx: rnd(-0.1, 0.1), vy: rnd(-0.25, -0.08),
  s: rnd(12, 17), a: rnd(0.08, 0.17), c: pick(),
}));

// دروع
const shields = Array.from({ length: 4 }, () => ({
  x: rnd(0, W), y: rnd(0, H), vx: rnd(-0.12, 0.12), vy: rnd(-0.18, -0.06), s: rnd(14, 22), c: pick(),
}));

// شبكة عصبية
const LAYERS = [3, 5, 5, 2];
const net = { x: W * 0.78, y: H * 0.72, w: 220, h: 130 };
const nodes = LAYERS.map((n, li) =>
  Array.from({ length: n }, (_, i) => ({
    x: (li / (LAYERS.length - 1)) * net.w,
    y: ((i + 1) / (n + 1)) * net.h,
  })));

function wrap(o, m = 80) {
  if (o.x < -m) o.x = W + m; if (o.x > W + m) o.x = -m;
  if (o.y < -m) o.y = H + m; if (o.y > H + m) o.y = -m;
}

function shield(x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x, y - s);
  ctx.lineTo(x + s * .8, y - s * .6);
  ctx.lineTo(x + s * .8, y + s * .1);
  ctx.quadraticCurveTo(x + s * .8, y + s * .8, x, y + s * 1.1);
  ctx.quadraticCurveTo(x - s * .8, y + s * .8, x - s * .8, y + s * .1);
  ctx.lineTo(x - s * .8, y - s * .6);
  ctx.closePath();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - s * .3, y + s * .1);
  ctx.lineTo(x - s * .05, y + s * .35);
  ctx.lineTo(x + s * .4, y - s * .2);
  ctx.stroke();
}

function drawNet(time) {
  const ox = net.x + Math.sin(time / 4000) * 20;
  const oy = net.y + Math.cos(time / 5000) * 14;
  ctx.lineWidth = 1;
  for (let l = 0; l < nodes.length - 1; l++) {
    for (const a of nodes[l]) for (const b of nodes[l + 1]) {
      const pulse = Math.max(0, Math.sin(time / 700 - l * 1.3));
      ctx.strokeStyle = `rgba(56,189,248,${0.05 + pulse * 0.14})`;
      ctx.beginPath();
      ctx.moveTo(ox + a.x, oy + a.y);
      ctx.lineTo(ox + b.x, oy + b.y);
      ctx.stroke();
    }
  }
  nodes.forEach((layer, l) => layer.forEach((n) => {
    const pulse = Math.max(0, Math.sin(time / 700 - l * 1.3));
    ctx.fillStyle = `rgba(125,211,252,${0.2 + pulse * 0.35})`;
    ctx.beginPath();
    ctx.arc(ox + n.x, oy + n.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }));
}

function drawCard(c, time) {
  const mono = "ui-monospace, Consolas, monospace";
  const chars = Array.from(c.t);
  const t = (time + c.phase) % 9000;
  const stage = t < 1500 ? 0 : t < 3000 ? 1 : t < 8000 ? 2 : 0; // 0 مشفر، 1 بيتفك، 2 متحقق
  if (time - c.last > 90) {
    c.last = time;
    c.scr = chars.map((ch) => (ch === " " || ch === "." ? ch : c.pool[Math.floor(Math.random() * c.pool.length)]));
    if (stage === 0) c.hash = hex(16);
  }
  const p = stage === 1 ? (t - 1500) / 1500 : stage === 2 ? 1 : 0;
  const text = chars.map((ch, i) => (i < p * chars.length ? ch : c.scr[i])).join("");

  ctx.save();
  ctx.font = `700 ${c.s}px ${mono}`;
  if (!c.w) { ctx.direction = c.dir; c.w = ctx.measureText(c.t).width + 80; }
  const w = c.w, h = c.s + 40;
  const x0 = c.x, y0 = c.y + Math.sin(time / 1500 + c.phase) * 6;
  const col = stage === 2 ? "45,212,191" : "56,189,248";

  // الإطار (أركان فقط)
  ctx.strokeStyle = `rgba(${col},0.35)`;
  ctx.lineWidth = 1.5;
  const k = 10;
  for (const [cx, cy, dx, dy] of [[x0, y0, 1, 1], [x0 + w, y0, -1, 1], [x0, y0 + h, 1, -1], [x0 + w, y0 + h, -1, -1]]) {
    ctx.beginPath();
    ctx.moveTo(cx + dx * k, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + dy * k);
    ctx.stroke();
  }

  // خط المسح
  const sy = y0 + ((time / 18) % h);
  ctx.strokeStyle = `rgba(${col},0.22)`;
  ctx.beginPath(); ctx.moveTo(x0 + 4, sy); ctx.lineTo(x0 + w - 4, sy); ctx.stroke();

  // الدرع
  ctx.strokeStyle = `rgba(${col},0.45)`;
  shield(x0 + 26, y0 + h / 2, 11);

  // الاسم
  ctx.font = `700 ${c.s}px ${mono}`;
  ctx.direction = c.dir;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = `rgba(${col},0.7)`;
  ctx.shadowBlur = 12;
  ctx.fillStyle = `rgba(${col},${stage === 2 ? 0.42 : 0.3})`;
  ctx.fillText(text, x0 + w / 2 + 16, y0 + h / 2);

  // الحالة والهاش
  ctx.shadowBlur = 0;
  ctx.direction = "ltr";
  ctx.textAlign = "left";
  ctx.font = `10px ${mono}`;
  ctx.fillStyle = `rgba(${col},0.38)`;
  ctx.fillText(["🔒 ENCRYPTED", "⏳ DECRYPTING...", "✓ VERIFIED"][stage], x0, y0 - 8);
  ctx.fillText(`SHA-256: ${c.hash}`, x0, y0 + h + 14);
  ctx.restore();
}

function frame(time) {
  ctx.clearRect(0, 0, W, H);

  for (const t of tokens) {
    if (!reduce) { t.x += t.vx; t.y += t.vy; wrap(t); }
    ctx.font = `${t.s}px ui-monospace, Consolas, monospace`;
    ctx.fillStyle = `rgba(${t.c},${t.a})`;
    ctx.fillText(t.t, t.x, t.y);
  }

  ctx.lineWidth = 1.5;
  for (const s of shields) {
    if (!reduce) { s.x += s.vx; s.y += s.vy; wrap(s); }
    ctx.strokeStyle = `rgba(${s.c},0.2)`;
    shield(s.x, s.y, s.s);
  }

  drawNet(time);

  for (const c of cards) {
    if (!reduce) { c.x += c.vx; c.y += c.vy; wrap(c, 260); }
    drawCard(c, time);
  }

  if (!reduce && !document.hidden) requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && !reduce) requestAnimationFrame(frame);
});