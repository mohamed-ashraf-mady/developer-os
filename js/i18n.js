// كل نص: [عربي, English]
const TEXT = {
  "nav.home": ["الرئيسية", "Home"],
  "nav.roadmap": ["المنهج", "Roadmap"],
  "nav.errors": ["دفتر الأخطاء", "Error Journal"],
  "nav.skills": ["المهارات", "Skills"],
  "nav.notes": ["المعرفة", "Knowledge"],
  "nav.practice": ["التمارين", "Practice"],
  "nav.projects": ["المشاريع", "Projects"],
  "nav.analytics": ["التحليلات", "Analytics"],
  "nav.settings": ["الإعدادات", "Settings"],
  "nav.logout": ["خروج", "Log out"],
  "nav.lang": ["English", "العربية"],

  "login.title": ["Developer OS | دخول", "Developer OS | Sign in"],
  "login.email": ["الإيميل", "Email"],
  "login.password": ["الباسورد (8 حروف على الأقل)", "Password (at least 8 characters)"],
  "login.signin": ["دخول", "Sign in"],
  "login.signup": ["حساب جديد", "Create account"],
  "login.created": ["تم! لو طلب تأكيد الإيميل، افتح الرسالة الأول.",
    "Done! If email confirmation is required, open the message first."],

  "home.start": ["🎯 ابدأ بإيه النهارده؟", "🎯 What should I start with today?"],
  "home.study": ["مذاكرتك", "Your study time"],
  "home.week": ["آخر 7 أيام:", "Last 7 days:"],
  "home.today": ["النهارده:", "Today:"],
  "home.min": ["دقيقة", "min"],
  "home.reviews": ["مراجعات النهارده", "Today's reviews"],
  "home.noReviews": ["مفيش مراجعات مستحقة 🎉", "No reviews due 🎉"],
  "home.tasks": ["المهام", "Tasks"],
  "home.newTask": ["مهمة جديدة", "New task"],
  "home.add": ["إضافة", "Add"],
  "home.done": ["تم", "Done"],
  "home.delete": ["حذف", "Delete"],

  "session.on": ["شغال على: {subject}", "Working on: {subject}"],
  "session.stop": ["إنهاء الجلسة", "End session"],
  "session.rate": ["قيّم تركيزك من 1 لـ 5", "Rate your focus from 1 to 5"],
  "session.what": ["هتذاكر إيه؟", "What will you study?"],
  "session.start": ["ابدأ جلسة", "Start session"],

  "review.forgot": ["نسيت", "Forgot"],
  "review.hard": ["صعب", "Hard"],
  "review.good": ["كويس", "Good"],
  "review.easy": ["سهل", "Easy"],

  "coach.empty": ["مفيش حاجة عاجلة. فعّل تراك من صفحة المنهج وهبدأ أوجّهك.",
    "Nothing urgent. Activate a track on the Roadmap page and I'll start guiding you."],
  "coach.next": ["👉 الخطوة الجاية: ", "👉 Next step: "],
  "coach.then": ["بعدها: ", "Then: "],
  "coach.why": ["ليه؟ ", "Why? "],
  "coach.open": ["افتح", "Open"],

  "rec.reviews": ["راجع {count} عنصر مستحق", "Review {count} due item(s)"],
  "rec.reviews.why": ["المراجعة في ميعادها بتثبّت اللي اتعلمته قبل ما يتنسي.",
    "Reviewing on time locks in what you learned before you forget it."],
  "rec.overdue": ["خلّص مهمة فات ميعادها: {name}", "Finish an overdue task: {name}"],
  "rec.overdue.why": ["دي مهمة متأخرة، وخلاصها بيفضّيلك دماغك.",
    "This task is overdue, and finishing it clears your head."],
  "rec.error": ["اشتغل على الخطأ المتكرر: {name}", "Work on a repeated error: {name}"],
  "rec.error.why": ["اتكرر {count} مرات، يعني ضعف حقيقي مش غلطة عابرة.",
    "It happened {count} times, so it's a real weakness, not a one-off."],
  "rec.review": ["راجع موديول: {name}", "Review module: {name}"],
  "rec.review.why": ["علّمته \"محتاج مراجعة\" في تراك {track}.",
    "You marked it \"needs review\" in the {track} track."],
  "rec.going": ["كمّل موديول: {name}", "Continue module: {name}"],
  "rec.going.why": ["ده اللي شغّال فيه حاليًا في تراك {track}، ومحدش بيتقن حاجة وهو سايبها نص نص.",
    "You're working on it in the {track} track. Half-finished work doesn't become mastery."],
  "rec.start": ["ابدأ موديول: {name}", "Start module: {name}"],
  "rec.start.why": ["ده الموديول الجاي بالترتيب في تراك {track}.",
    "It's the next module in the {track} track."],
  "rec.track": ["فعّل تراك: {name}", "Activate track: {name}"],
  "rec.track.why": ["ده أول تراك في الترتيب اللي ماخلصتوش. فعّله وهقولك تبدأ بأنهي موديول.",
    "It's the first unfinished track in order. Activate it and I'll tell you where to start."],
  "rec.weak": ["قوّي مهارة: {name}", "Strengthen skill: {name}"],
  "rec.weak.why": ["مستواها {level} ({label})، وأضعف بُعد فيها: {dim}.",
    "Level {level} ({label}). Weakest dimension: {dim}."],
  "rec.old": ["أعد تقييم مهارة: {name}", "Reassess skill: {name}"],
  "rec.old.why": ["آخر تقييم من أكتر من 30 يوم، وبنتأكد إنك لسه محتفظ بيها.",
    "Last assessed over 30 days ago. Let's check you still retain it."],
  "rec.first": ["قيّم أول مهارة عندك", "Assess your first skill"],
  "rec.first.why": ["من غير تقييم بدليل، مش هقدر أحدد نقاط ضعفك الحقيقية.",
    "Without evidence-based assessment I can't find your real weaknesses."],

  "level.0": ["لم يبدأ", "Not started"],
  "level.1": ["مبتدئ", "Beginner"],
  "level.2": ["في تطور", "Developing"],
  "level.3": ["كفء", "Competent"],
  "level.4": ["متقدم", "Advanced"],
  "level.5": ["محترف", "Proficient"],
  "dim.conceptual": ["الفهم النظري", "Conceptual understanding"],
  "dim.practical": ["التطبيق العملي", "Practical application"],
  "dim.problem_solving": ["حل المشكلات", "Problem solving"],
  "dim.independent_exec": ["التنفيذ باستقلالية", "Independent execution"],
  "dim.retention": ["الاحتفاظ بالمعلومة", "Knowledge retention"],
};

let lang = localStorage.getItem("lang") === "en" ? "en" : "ar";

export const getLang = () => lang;
export const getDir = () => (lang === "en" ? "ltr" : "rtl");

export function setLang(next) {
  lang = next === "en" ? "en" : "ar";
  localStorage.setItem("lang", lang);
}

export function t(key, vars = {}) {
  const entry = TEXT[key];
  if (!entry) return key;
  const text = entry[lang === "en" ? 1 : 0];
  return text.replace(/\{(\w+)\}/g, (match, name) => vars[name] ?? match);
}

// بتتنادى في الصفحات المترجمة بس
export function applyTranslations() {
  document.documentElement.lang = lang;
  document.documentElement.dir = getDir();
  for (const node of document.querySelectorAll("[data-i18n]")) {
    node.textContent = t(node.dataset.i18n);
  }
  for (const node of document.querySelectorAll("[data-i18n-placeholder]")) {
    node.placeholder = t(node.dataset.i18nPlaceholder);
  }
}