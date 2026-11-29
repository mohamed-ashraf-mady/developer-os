import { getLang } from "./i18n.js";

const L = (ar, en) => (getLang() === "ar" ? ar : en);
const page = location.pathname.split("/").pop() || "index.html";

const subtitles = {
  "roadmap.html": ["خريطة تعلمك خطوة بخطوة", "Your learning map, step by step"],
  "tasks.html": ["رتّب شغلك وخلّصه واحدة واحدة", "Plan your work and finish it one by one"],
  "sessions.html": ["وقت مذاكرتك الحقيقي", "Your real study time"],
  "reviews.html": ["راجع قبل ما تنسى", "Review before you forget"],
  "lessons.html": ["ذاكر وسجّل اللي فهمته", "Study and record what you understood"],
  "notes.html": ["ملاحظاتك في مكان واحد", "All your notes in one place"],
  "skills.html": ["قيّم مستواك بصراحة", "Rate your level honestly"],
  "assessments.html": ["اختبر فهمك", "Test your understanding"],
  "links.html": ["إيه اللي تتعلمه قبل إيه", "What to learn before what"],
  "resources.html": ["المصادر اللي بتذاكر منها", "The resources you study from"],
  "practice.html": ["إيدك في الكود", "Hands on code"],
  "projects.html": ["ابني حاجات تثبت مستواك", "Build things that prove your level"],
  "errors.html": ["كل غلطة درس", "Every mistake is a lesson"],
  "analytics.html": ["أرقامك من بياناتك", "Your numbers, from your data"],
  "career.html": ["طريقك للشغل", "Your path to a job"],
  "interview.html": ["جهّز نفسك للمقابلة", "Get ready for the interview"],
  "settings.html": ["ظبّط الموقع على مزاجك", "Make it yours"],
};

function make(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
function addToHead(tag, attrs) {
  document.head.append(Object.assign(document.createElement(tag), attrs));
}

addToHead("link", { rel: "stylesheet", href: "css/details.css" });
addToHead("link", {
  rel: "icon",
  href: "data:image/svg+xml," + encodeURIComponent(
    "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='85'>⚡</text></svg>"
  ),
});

// تأكيد قبل الحذف
document.addEventListener("click", (e) => {
  const b = e.target.closest?.("button.danger");
  if (!b || b.dataset.sure || b.dataset.undo) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  const text = b.textContent;
  b.dataset.sure = "yes";
  b.textContent = L("متأكد؟ دوس تاني", "Sure? Click again");
  setTimeout(() => {
    delete b.dataset.sure;
    b.textContent = text;
  }, 3000);
}, true);

// بيشتغل بعد ما الصفحة والقائمة يترسموا
setTimeout(() => {
  const title = document.querySelector(".page-head h1");
  if (title) {
    document.title = `${title.textContent} · Developer OS`;
    if (subtitles[page]) {
      const box = make("div");
      title.before(box);
      box.append(title, make("p", "", L(...subtitles[page])));
    }
  }

  if (page === "index.html") {
    const today = new Date().toLocaleDateString(L("ar-EG", "en-US"),
      { weekday: "long", day: "numeric", month: "long" });
    document.getElementById("hello")?.before(make("span", "chip", "📅 " + today));
  }

  const links = document.querySelector(".links");
  const active = links?.querySelector("a.active");
  if (active) links.scrollTop = active.offsetTop - links.offsetTop - links.clientHeight / 2;

  const up = make("button", "", "⬆️");
  up.type = "button";
  up.hidden = true;
  up.title = L("لفوق", "Back to top");
  up.onclick = () => scrollTo({ top: 0, behavior: "smooth" });
  addEventListener("scroll", () => (up.hidden = scrollY < 400), { passive: true });
  // document.querySelector(".dock")?.prepend(up);
}, 0);