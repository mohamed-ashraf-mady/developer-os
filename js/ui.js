import "./details.js";
import "./dialog.js";
import "./enhance.js";
import { getLang } from "./i18n.js";
import { icon } from "./icons.js";

const page = location.pathname.split("/").pop() || "index.html";
const L = (ar, en) => (getLang() === "ar" ? ar : en);
const icons = {
  "roadmap.html": "map", "tasks.html": "check", "sessions.html": "timer", "reviews.html": "repeat",
  "lessons.html": "book", "notes.html": "note", "skills.html": "target", "assessments.html": "flask",
  "links.html": "link", "resources.html": "bookmark", "practice.html": "code", "projects.html": "rocket",
  "errors.html": "bug", "analytics.html": "chart", "career.html": "briefcase", "interview.html": "mic",
  "settings.html": "sliders",
};

function make(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
function button(text, onClick, className) {
  const b = make("button", className, text);
  b.type = "button";
  b.onclick = onClick;
  return b;
}

// أيقونة لزرار في الشريط العائم (النص القديم بيفضل مستخبي)
function dockIcon(b, name, emoji) {
  b.classList.add("dock-btn", "dock-" + name);
  if (!b.querySelector("svg")) b.replaceChildren(icon(name), make("span", "dock-hidden", emoji));
}

document.documentElement.dataset.accent = localStorage.getItem("accent") || "violet";

// ترتيب الصفحات في كروت
if (page === "login.html") {
  document.body.classList.add("login");
} else if (page !== "index.html") {
  const title = document.querySelector("body > h1");
  if (title) {
    const head = make("header", "page-head");
    title.before(head);
    const badge = make("span", "");
    badge.append(icon(icons[page] || "bolt"));
    head.append(badge, title);  }
  for (const h2 of document.querySelectorAll("body > h2")) {
    const card = make("section", "card");
    h2.before(card);
    card.append(h2);
    let next = card.nextSibling;
    while (next && !["H2", "SCRIPT"].includes(next.nodeName) && next.id !== "err") {
      const after = next.nextSibling;
      card.append(next);
      next = after;
    }
  }
}

// الإضاءة اللي بتمشي مع الماوس
let lit;
document.addEventListener("pointermove", (e) => {
  const box = e.target.closest?.(".card, li, details, .page-head");
  if (lit && lit !== box) {
    lit.style.removeProperty("--mx");
    lit.style.removeProperty("--my");
  }
  lit = box;
  if (!box) return;
  const r = box.getBoundingClientRect();
  box.style.setProperty("--mx", e.clientX - r.left + "px");
  box.style.setProperty("--my", e.clientY - r.top + "px");
});

// تلوين زراير الحذف
function markDanger() {
  for (const b of document.querySelectorAll("button:not(.danger)")) {
    if (/^(حذف|امسح|مسح|Delete)/.test(b.textContent.trim())) b.classList.add("danger");
  }
}
new MutationObserver(markDanger).observe(document.body, { childList: true, subtree: true });
markDanger();

function toast(message) {
  const note = make("div", "toast", message);
  note.setAttribute("role", "status");
  document.body.append(note);
  setTimeout(() => note.remove(), 8000);
}

// الأدوات العائمة
const dock = make("div", "dock");
const colors = make("div", "panel");
const timer = make("div", "panel");
colors.hidden = true;
timer.hidden = true;

function openPanel(panel) {
  const show = panel.hidden;
  colors.hidden = true;
  timer.hidden = true;
  panel.hidden = !show;
}

for (const [name, color] of [["violet", "#7c3aed"], ["blue", "#2563eb"], ["green", "#059669"], ["orange", "#ea580c"]]) {
  const dot = button("", () => {
    document.documentElement.dataset.accent = name;
    localStorage.setItem("accent", name);
    colors.hidden = true;
  }, "dot");
  dot.style.background = color;
  dot.setAttribute("aria-label", name);
  colors.append(dot);
}

const clock = button("⏳", () => openPanel(timer));
clock.title = L("مؤقت التركيز", "Focus timer");

function tick() {
  const end = Number(localStorage.getItem("focusEnd"));
  const left = Math.ceil((end - Date.now()) / 1000);
  if (end && left > 0) {
    const m = String(Math.floor(left / 60)).padStart(2, "0");
    const s = String(left % 60).padStart(2, "0");
    clock.textContent = `${m}:${s}`;
    clock.classList.add("running");
    return;
  }
  clock.classList.remove("running");
  dockIcon(clock, "timer", "⏳");
  if (end) {
    localStorage.removeItem("focusEnd");
    toast(L("وقت التركيز خلص 👏 خد بريك 5 دقايق", "Focus time is over 👏 Take a 5 minute break"));
  }
}

for (const minutes of [25, 50]) {
  timer.append(button(L(`${minutes} دقيقة`, `${minutes} min`), () => {
    localStorage.setItem("focusEnd", Date.now() + minutes * 60000);
    timer.hidden = true;
    tick();
  }));
}
timer.append(button(L("إيقاف", "Stop"), () => {
  localStorage.removeItem("focusEnd");
  timer.hidden = true;
  tick();
}));

const paint = button("🎨", () => openPanel(colors));
paint.title = L("لون الموقع", "Accent color");
dockIcon(paint, "palette", "🎨");
dock.append(colors, timer, paint, clock);
document.body.append(dock);

// البحث السريع بين الصفحات
if (page !== "login.html") {
  const dialog = make("dialog", "search");
  const input = make("input");
  input.placeholder = L("روح لأي صفحة...", "Jump to a page...");
  const results = make("div", "results");
  dialog.append(input, results);

  function filter() {
    const q = input.value.trim().toLowerCase();
    const matches = [...document.querySelectorAll(".links a")]
      .filter((a) => a.textContent.toLowerCase().includes(q))
      .map((a) => {
        const link = make("a");
        link.append(...[...a.children].map((c) => c.cloneNode(true)));
        link.href = a.href;
        link.dataset.g = a.dataset.g;
        return link;
      });
    results.replaceChildren(...matches);
  }
  function openSearch() {
    if (dialog.open) return;
    input.value = "";
    filter();
    dialog.showModal();
    input.focus();
  }

  input.oninput = filter;
  input.onkeydown = (e) => {
    if (e.key === "Enter") results.querySelector("a")?.click();
  };
  dialog.onclick = (e) => { if (e.target === dialog) dialog.close(); };
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.code === "KeyK") {
      e.preventDefault();
      openSearch();
    }
  });

  const find = button("🔍", openSearch);
  find.title = "Ctrl + K";
  dockIcon(find, "search", "🔍");
  dock.prepend(find);
  document.body.append(dialog);
}

setInterval(tick, 1000);
tick();