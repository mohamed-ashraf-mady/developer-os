import "./bg-extras.js";
import "./ui.js";
import { signOut } from "./auth.js";
import { getSettings, updateSettings } from "./settings.service.js";
import { t, getLang, setLang, getDir } from "./i18n.js";
import { icon } from "./icons.js";

document.head.append(Object.assign(document.createElement("link"),
  { rel: "stylesheet", href: "css/nav-icons.css" }));

export function applyTheme(next) {
  document.documentElement.dataset.theme = next;
  localStorage.setItem("theme", next);
  document.dispatchEvent(new CustomEvent("themechange", { detail: next }));
}

export function applyLanguage(next) {
  if (next === getLang()) return;
  setLang(next);
  location.reload();
}

function showError(e) {
  const err = document.getElementById("err");
  if (err) err.textContent = e.message;
}

function make(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(text, onClick) {
  const b = make("button", "", text);
  b.type = "button";
  b.onclick = onClick;
  return b;
}

applyTheme(localStorage.getItem("theme") || "dark");
document.documentElement.dir = getDir();
document.documentElement.lang = getLang();

const groups = [
  ["الرئيسية", "Main", [
    ["index.html", "nav.home", "home"],
    ["roadmap.html", "nav.roadmap", "map"],
    ["tasks.html", "المهام", "check"],
    ["sessions.html", "الجلسات", "timer"],
    ["reviews.html", "المراجعات", "repeat"],
  ]],
  ["التعلم", "Learning", [
    ["lessons.html", "الدروس", "book"],
    ["notes.html", "nav.notes", "note"],
    ["skills.html", "nav.skills", "target"],
    ["assessments.html", "الاختبارات", "flask"],
    ["links.html", "الاعتماديات", "link"],
    ["resources.html", "المصادر", "bookmark"],
  ]],
  ["التطبيق", "Practice", [
    ["practice.html", "nav.practice", "code"],
    ["projects.html", "nav.projects", "rocket"],
    ["errors.html", "nav.errors", "bug"],
  ]],
  ["المتابعة", "Growth", [
    ["analytics.html", "nav.analytics", "chart"],
    ["career.html", "المسار المهني", "briefcase"],
    ["interview.html", "المقابلات", "mic"],
    ["settings.html", "nav.settings", "sliders"],
  ]],
];

const current = location.pathname.split("/").pop() || "index.html";
const isLogin = current === "login.html";
let userChangedTheme = false;

const actions = make("div", "actions");
const themeButton = button("", async () => {
  userChangedTheme = true;
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(next);
  if (isLogin) return;
  try { await updateSettings({ theme: next }); }
  catch (e) { showError(e); }
});
themeButton.append(icon("sun", "ico-sun"), icon("moon", "ico-moon"));
themeButton.title = getLang() === "ar" ? "غيّر الثيم" : "Toggle theme";
themeButton.setAttribute("aria-label", themeButton.title);
actions.append(themeButton);

actions.append(button(t("nav.lang"), async () => {
  const next = getLang() === "ar" ? "en" : "ar";
  try {
    if (!isLogin) await updateSettings({ language: next });
    applyLanguage(next);
  } catch (e) { showError(e); }
}));

const host = document.getElementById("nav");

if (isLogin) {
  const bar = make("div", "topbar");
  bar.append(make("span", "brand", "Developer OS"), actions);
  host.replaceChildren(bar);
} else {
  const out = button(t("nav.logout"), async () => {
    await signOut();
    location.href = "login.html";
  });
  out.className = "with-ico";
  out.prepend(icon("logout"));
  actions.append(out);

  const side = make("aside", "side");
  const links = make("nav", "links");
  groups.forEach(([ar, en, pages], g) => {
    links.append(make("div", "group", getLang() === "ar" ? ar : en));
    for (const [href, key, name] of pages) {
      const a = make("a", href === current ? "active" : "");
      a.href = href;
      a.dataset.g = g;
      const tile = make("span", "nav-tile");
      tile.append(icon(name));
      a.append(tile, make("span", "", t(key)));
      links.append(a);
    }
  });
  const brand = make("span", "brand");
  brand.append(icon("bolt", "brand-ico"), "Developer OS");
  side.append(brand, links, actions);

  const shade = make("div", "shade");
  const toggle = () => { side.classList.toggle("open"); shade.classList.toggle("open"); };
  const menu = button("", toggle);
  menu.className = "menu";
  menu.append(icon("menu"));
  menu.setAttribute("aria-label", getLang() === "ar" ? "القائمة" : "Menu");
  shade.onclick = toggle;

  document.body.classList.add("has-side");
  host.replaceChildren(menu, shade, side);
}

// الداتابيز هي المرجع للثيم واللغة
if (!isLogin) {
  getSettings()
    .then((s) => {
      if (!s) return;
      if (!userChangedTheme) applyTheme(s.theme);
      applyLanguage(s.language);
    })
    .catch(showError);
}