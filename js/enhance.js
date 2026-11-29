// تحسينات عامة لكل الصفحات. بيتشغل من ui.js

// تحميل polish.css آخر حاجة عشان يغلب أي ستايل قبله
const css = document.createElement("link");
css.rel = "stylesheet";
css.href = new URL("../css/polish.css", import.meta.url);
document.head.append(css);

const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

// 1) العدّادات: لما الرقم الحقيقي يتغير، بيعدّ لحد القيمة بنعومة
const running = new WeakSet();
function countUp(node) {
  const text = node.textContent.trim();
  const target = Number(text);
  if (text === "" || !Number.isFinite(target) || running.has(node)) return;
  const from = Number(node.dataset.shown ?? 0);
  node.dataset.shown = target;
  if (calm || from === target) return;
  const decimals = (text.split(".")[1] || "").length;
  running.add(node);
  const start = performance.now();
  const step = (now) => {
    const p = Math.min(1, (now - start) / 600);
    node.textContent = (from + (target - from) * (1 - (1 - p) ** 3)).toFixed(decimals);
    if (p < 1) requestAnimationFrame(step);
    else { node.textContent = text; running.delete(node); }
  };
  requestAnimationFrame(step);
}
const scanCounters = () => document.querySelectorAll(".grid.mini strong").forEach(countUp);
new MutationObserver(scanCounters).observe(document.body, { childList: true, subtree: true, characterData: true });
scanCounters();

// 2) موجة خفيفة لما تدوس على أي زرار
document.addEventListener("pointerdown", (e) => {
  const b = e.target.closest("button");
  if (!b || b.disabled || calm) return;
  const r = b.getBoundingClientRect();
  const size = Math.max(r.width, r.height);
  const wave = document.createElement("span");
  wave.className = "ripple";
  wave.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - r.left - size / 2}px;top:${e.clientY - r.top - size / 2}px`;
  b.append(wave);
  setTimeout(() => wave.remove(), 650);
});

// 3) رسالة النجاح بتختفي لوحدها بعد 6 ثواني (الخطأ بيفضل لحد ما تصلحه)
const ok = document.getElementById("ok");
if (ok) {
  let timer;
  new MutationObserver(() => {
    clearTimeout(timer);
    if (ok.textContent) timer = setTimeout(() => { ok.textContent = ""; }, 6000);
  }).observe(ok, { childList: true, characterData: true, subtree: true });
}

// 4) اختصارات الكيبورد
const typing = (el) => el.closest("input, textarea, select, [contenteditable]");
document.addEventListener("keydown", (e) => {
  // "/" بيروح لخانة البحث في الصفحة
  if (e.key === "/" && !typing(e.target)) {
    const box = [...document.querySelectorAll("#find, #search, #q")].find((x) => x.offsetParent);
    if (box) { e.preventDefault(); box.focus(); }
  }
  // Ctrl + Enter جوه أي فورم بيدوس زرار الحفظ أو الإضافة
  if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && typing(e.target)) {
    const scope = e.target.closest(".fields, .card");
    const main = scope?.querySelector("button:not(.ghost):not(.remove):not(:disabled)");
    if (main) { e.preventDefault(); main.click(); }
  }
});


// =========================================================
// لمسات البرمجة + السلاسة
// =========================================================
import { notify } from "./dialog.js";

const pageName = (location.pathname.split("/").pop() || "index.html").replace(".html", "");

// 6) رموز كود طايرة في الخلفية (خفيفة ومابتتحركش لو "تقليل الحركة" مفعّل)
if (!calm) {
  const TOKENS = ["{ }", "</>", "=>", "( )", "[ ]", "&&", "!==", "fn()", "SELECT *", "git push",
    "const", "0101", "λ", "async", "404", "::", "/* */", "npm i", "return", "null", "#!", "++"];
  const bg = document.createElement("div");
  bg.className = "code-bg";
  bg.setAttribute("aria-hidden", "true");
  for (let i = 0; i < 18; i++) {
    const s = document.createElement("span");
    s.textContent = TOKENS[i % TOKENS.length];
    const d = 22 + Math.random() * 26;
    s.style.cssText = `left:${Math.random() * 96}%;--s:${12 + Math.random() * 9}px;`
      + `--d:${d}s;--w:${-Math.random() * d}s;--r:${Math.random() * 40 - 20}deg`;
    bg.append(s);
  }
  document.body.prepend(bg);
}

// 8) بلوكات الكود: نافذة محرر + زرار نسخ
function decorate(pre) {
  if (pre.classList.contains("code-win") || pre.closest("dialog")) return;
  const code = pre.textContent;
  pre.classList.add("code-win");
  const copy = document.createElement("button");
  copy.type = "button";
  copy.className = "copy-btn";
  copy.textContent = "نسخ";
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(code);
      copy.textContent = "اتنسخ ✓";
    } catch {
      copy.textContent = "مانفعش";
    }
    setTimeout(() => { copy.textContent = "نسخ"; }, 1500);
  };
  pre.append(copy);
}
const scanPre = () => document.querySelectorAll("pre").forEach(decorate);
new MutationObserver(scanPre).observe(document.body, { childList: true, subtree: true });
scanPre();

// 9) شريط تحميل فوق الصفحة وقت أي طلب للسيرفر
const bar = document.createElement("div");
bar.className = "load-bar";
document.body.append(bar);
let pending = 0;
let showTimer;
const realFetch = window.fetch.bind(window);
window.fetch = async (...args) => {
  if (++pending === 1) showTimer = setTimeout(() => bar.classList.add("on"), 150);
  try { return await realFetch(...args); }
  finally {
    if (--pending === 0) { clearTimeout(showTimer); bar.classList.remove("on"); }
  }
};

// 10) "?" بيعرض كل الاختصارات
document.addEventListener("keydown", (e) => {
  if (e.key !== "?" || typing(e.target)) return;
  e.preventDefault();
  notify([
    "⌨️ اختصارات الكيبورد",
    "",
    "Ctrl + K  ←  روح لأي صفحة",
    "/  ←  خانة البحث في الصفحة",
    "Ctrl + Enter  ←  حفظ أو إضافة من الفورم",
    "Esc  ←  اقفل أي نافذة",
    "?  ←  الشاشة دي",
  ].join("\n"));
});

// زرار الرجوع لفوق جوه شريط الأدوات العائم، ومعاه دايرة تقدم النزول
setTimeout(() => {
  const dock = document.querySelector(".dock");
  if (!dock) return;
  const up = document.createElement("button");
  up.type = "button";
  up.className = "up";
  up.textContent = "↑";
  up.title = "لفوق";
  up.setAttribute("aria-label", "لفوق");
  // طلوع ناعم: بيبدأ بالراحة ويسرّع ويهدى في الآخر
  up.onclick = () => {
    const from = scrollY;
    if (!from) return;
    const time = Math.min(900, 400 + from / 6);
    const start = performance.now();
    const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
    const step = (now) => {
      const p = Math.min(1, (now - start) / time);
      window.scrollTo(0, from * (1 - ease(p)));
      if (p < 1) requestAnimationFrame(step);
    };
    document.documentElement.style.scrollBehavior = "auto";
    requestAnimationFrame(step);
    setTimeout(() => { document.documentElement.style.scrollBehavior = ""; }, time + 50);
  };
dock.append(up);

  let waiting = false;
  const update = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    up.classList.toggle("show", scrollY > 400);
    up.style.setProperty("--p", max > 0 ? `${((scrollY / max) * 100).toFixed(1)}%` : "0%");
    waiting = false;
  };
  addEventListener("scroll", () => {
    if (!waiting) { waiting = true; requestAnimationFrame(update); }
  }, { passive: true });
  update();
});

// شبكة نقط متوصلة بتتحرك في الخلفية، وبتتفاعل مع الماوس
(() => {
  const cv = document.createElement("canvas");
  cv.className = "net-bg";
  cv.setAttribute("aria-hidden", "true");
  document.body.prepend(cv);
  const ctx = cv.getContext("2d");

  let w = 0, h = 0, pts = [], color = "139, 92, 246", mouse = null, raf = 0;
  const LINK = 130;   // أقصى مسافة بين نقطتين عشان يتوصلوا
  const MOUSE = 170;  // أقصى مسافة بين الماوس والنقطة

  const readColor = () => {
    color = getComputedStyle(document.documentElement).getPropertyValue("--rgb").trim() || color;
  };

  function resize() {
    const dpr = Math.min(2, devicePixelRatio || 1);
    w = innerWidth; h = innerHeight;
    cv.width = w * dpr; cv.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.round(Math.min(70, (w * h) / 20000));
    pts = Array.from({ length: count }, () => ({
      x: Math.random() * w, y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.35, vy: (Math.random() - 0.5) * 0.35,
    }));
  }

  function frame() {
    ctx.clearRect(0, 0, w, h);
    for (const p of pts) {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > w) p.vx *= -1;
      if (p.y < 0 || p.y > h) p.vy *= -1;
    }
    ctx.lineWidth = 1;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      for (let j = i + 1; j < pts.length; j++) {
        const b = pts[j];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < LINK) {
          ctx.strokeStyle = `rgba(${color}, ${(1 - d / LINK) * 0.22})`;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
      if (mouse) {
        const d = Math.hypot(a.x - mouse.x, a.y - mouse.y);
        if (d < MOUSE) {
          ctx.strokeStyle = `rgba(${color}, ${(1 - d / MOUSE) * 0.45})`;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
        }
      }
      ctx.fillStyle = `rgba(${color}, 0.55)`;
      ctx.beginPath(); ctx.arc(a.x, a.y, 1.7, 0, Math.PI * 2); ctx.fill();
    }
    raf = requestAnimationFrame(frame);
  }

  addEventListener("pointermove", (e) => { mouse = { x: e.clientX, y: e.clientY }; }, { passive: true });
  document.addEventListener("pointerleave", () => { mouse = null; });

  let resizeTimer;
  addEventListener("resize", () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(resize, 200); });

  // بيقف لما التبويب يبقى مستخبي عشان مايستهلكش الجهاز
  document.addEventListener("visibilitychange", () => {
    cancelAnimationFrame(raf);
    if (!document.hidden) raf = requestAnimationFrame(frame);
  });

  // لما لون الموقع أو الثيم يتغير، الشبكة تاخد اللون الجديد
  new MutationObserver(() => setTimeout(readColor)).observe(document.documentElement, {
    attributes: true, attributeFilter: ["data-accent", "data-theme"],
  });

  readColor();
  resize();
  raf = requestAnimationFrame(frame);
})();

// =========================================================
// تحفيز: احتفال بالإنجاز + تحية اليوم
// =========================================================

// 🎉 احتفال يطلع من نقطة معينة
function confetti(x = innerWidth / 2, y = innerHeight / 3) {
  const cv = document.createElement("canvas");
  cv.className = "confetti";
  document.body.append(cv);
  const dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = innerWidth * dpr;
  cv.height = innerHeight * dpr;
  const c = cv.getContext("2d");
  c.scale(dpr, dpr);

  const rgb = getComputedStyle(document.documentElement).getPropertyValue("--rgb").trim() || "139, 92, 246";
  const colors = [`rgb(${rgb})`, "#f472b6", "#34d399", "#fbbf24", "#22d3ee"];
  const parts = Array.from({ length: 110 }, () => {
    const a = Math.random() * Math.PI * 2;
    const s = 3 + Math.random() * 7;
    return {
      x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 4,
      r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.3,
      w: 5 + Math.random() * 5, h: 3 + Math.random() * 4,
      color: colors[(Math.random() * colors.length) | 0],
    };
  });

  const start = performance.now();
  const step = (now) => {
    const t = now - start;
    c.clearRect(0, 0, innerWidth, innerHeight);
    c.globalAlpha = Math.max(0, 1 - t / 1800);
    for (const p of parts) {
      p.vy += 0.18; p.vx *= 0.99;
      p.x += p.vx; p.y += p.vy; p.r += p.vr;
      c.save();
      c.translate(p.x, p.y);
      c.rotate(p.r);
      c.fillStyle = p.color;
      c.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      c.restore();
    }
    if (t < 1800) requestAnimationFrame(step);
    else cv.remove();
  };
  requestAnimationFrame(step);
  navigator.vibrate?.(30);
}

// أي زرار بيبدأ بـ ✅ (تم، اتحل، اتحقق...) = احتفال، بس لو العملية نجحت فعلًا
document.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b || !b.textContent.trim().startsWith("✅")) return;
  const r = b.getBoundingClientRect();
  const x = r.left + r.width / 2;
  const y = r.top + r.height / 2;
  setTimeout(() => {
    const failed = document.getElementById("err")?.textContent;
    const asking = document.querySelector("dialog.ask");
    if (!failed && !asking) confetti(x, y);
  }, 700);
});

// احتفال لما رسالة النجاح فيها "مبروك"
const okBox = document.getElementById("ok");
if (okBox) {
  new MutationObserver(() => {
    if (okBox.textContent.includes("مبروك")) confetti();
  }).observe(okBox, { childList: true, characterData: true, subtree: true });
}

// احتفال لما مؤقت التركيز يخلص
new MutationObserver((list) => {
  for (const m of list) {
    for (const n of m.addedNodes) {
      if (n.classList?.contains("toast") && !n.classList.contains("hello") && n.textContent.includes("👏")) confetti();
    }
  }
}).observe(document.body, { childList: true });

// 👋 تحية مرة واحدة في اليوم
(() => {
  if (pageName === "login") return;
  const today = new Date().toDateString();
  try {
    if (localStorage.getItem("hello") === today) return;
    localStorage.setItem("hello", today);
  } catch { return; }

  const hour = new Date().getHours();
  const greeting =
    hour < 5 ? "سهران بتذاكر؟ 🦉 خد بالك من نومك برضه" :
    hour < 12 ? "صباح الخير ☀️" :
    hour < 17 ? "يومك حلو 🌤️" :
    hour < 22 ? "مساء الخير 🌙" :
    "مساء الفل 🌙";

  const LINES = [
    "خطوة صغيرة النهارده أحسن من خطة كبيرة مستنية.",
    "كل error بتفهمه بيفضل معاك.",
    "افهم الفكرة الأول، والسينتاكس بييجي لوحده.",
    "25 دقيقة تركيز بس تعمل فرق.",
    "مش لازم تخلّص كله. ابدأ بس.",
    "الـ bug مستنيك تفهمه، مش تخاف منه.",
    "اكتب كود بإيدك، حتى لو صغير.",
    "اللي بتتعلمه النهارده هيبان في مشروعك الجاي.",
  ];
  const line = LINES[(Math.random() * LINES.length) | 0];

  setTimeout(() => {
    const t = document.createElement("div");
    t.className = "toast hello";
    t.setAttribute("role", "status");
    t.textContent = `${greeting}\n${line}`;
    t.onclick = () => t.remove();
    document.body.append(t);
    setTimeout(() => t.remove(), 7000);
  }, 900);
})();

// =========================================================
// تفاصيل احترافية
// =========================================================

// Skeleton: أي قايمة فاضية وقت فتح الصفحة بيظهر فيها شكل كروت بيلمع لحد ما الداتا توصل
(() => {
  const boxes = [...document.querySelectorAll(".stack[id], .grid[id]:not(.mini)")]
    .filter((b) => !b.children.length);
  for (const box of boxes) {
    for (let i = 0; i < 3; i++) {
      const s = document.createElement("div");
      s.className = "skel";
      s.setAttribute("aria-hidden", "true");
      s.append(document.createElement("i"), document.createElement("i"), document.createElement("i"));
      box.append(s);
    }
    // أول ما الصفحة تحط أي حاجة حقيقية، الـ skeleton يمشي
    const watch = new MutationObserver(() => {
      if ([...box.children].some((c) => !c.classList.contains("skel"))) {
        box.querySelectorAll(".skel").forEach((s) => s.remove());
        watch.disconnect();
      }
    });
    watch.observe(box, { childList: true });
  }
  // أمان: لو حاجة اتأخرت جدًا، يمشي بعد 10 ثواني
  setTimeout(() => document.querySelectorAll(".skel").forEach((s) => s.remove()), 10000);
})();

// عنوان التبويب: "المهام • Developer OS"
if (!document.title.includes("Developer OS")) document.title = `${document.title} • Developer OS`;

// أيقونة الموقع في التبويب (</> بتدرج بنفسجي)
if (!document.querySelector("link[rel~='icon']")) {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'>
    <defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'>
    <stop offset='0' stop-color='#7c3aed'/><stop offset='1' stop-color='#4f46e5'/></linearGradient></defs>
    <rect width='64' height='64' rx='16' fill='url(#g)'/>
    <path d='M24 22 14 32l10 10M40 22l10 10-10 10M35 18l-6 28' stroke='#fff' stroke-width='5'
    fill='none' stroke-linecap='round' stroke-linejoin='round'/></svg>`;
  const icon = document.createElement("link");
  icon.rel = "icon";
  icon.href = "data:image/svg+xml," + encodeURIComponent(svg);
  document.head.append(icon);
}

// مسودات: لو قفلت الصفحة بالغلط وانت بتكتب، الكلام يرجع لما تفتحها تاني
(() => {
  if (pageName === "login") return;
  const SKIP = new Set(["find", "search", "q", "fTag", "email", "displayName"]);
  const fields = [...document.querySelectorAll("textarea[id], input[id]")].filter((f) =>
    !SKIP.has(f.id) && (f.tagName === "TEXTAREA" || ["text", "url", ""].includes(f.getAttribute("type") ?? "")));
  const key = (f) => `draft:${pageName}:${f.id}`;

  // استرجاع
  for (const f of fields) {
    try {
      const saved = localStorage.getItem(key(f));
      if (saved && !f.value) f.value = saved;
    } catch {}
  }
  // حفظ وقت قفل الصفحة (الحقل الفاضي بيمسح مسودته)
  addEventListener("pagehide", () => {
    for (const f of fields) {
      try {
        if (f.value.trim()) localStorage.setItem(key(f), f.value);
        else localStorage.removeItem(key(f));
      } catch {}
    }
  });
})();