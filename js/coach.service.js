import { dueReviews } from "./reviews.service.js";
import { listErrors } from "./errors.service.js";
import { listTasks } from "./tasks.service.js";
import { listTracks, getModules, getReadyTopics } from "./roadmap.service.js";
import { listSkillStatus, weakestDim } from "./skills.service.js";
import { toDateStr } from "./analytics.service.js";
import { t, getLang } from "./i18n.js";

// ترتيب التراكات المقترح للبداية. تقدر تغيّره براحتك.
const TRACK_ORDER = [
  "cs-fundamentals", "database", "backend", "software-engineering",
  "infrastructure", "data-engineering", "cybersecurity", "ai", "advanced-career",
];

function rec(key, vars = {}, link) {
  return { title: t(key, vars), reason: t(`${key}.why`, vars), link };
}

export async function getRecommendations() {
  const recs = [];
  const today = toDateStr(new Date());
  const [reviews, errors, tasks, tracks] = await Promise.all([
    dueReviews(), listErrors(), listTasks(), listTracks(),
  ]);

  if (reviews.length) recs.push(rec("rec.reviews", { count: reviews.length }));

  const overdue = tasks.filter((task) => task.due_date && task.due_date < today && task.status !== "postponed");  if (overdue.length) recs.push(rec("rec.overdue", { name: overdue[0].title }));

  const repeated = errors.filter((e) => !e.resolved && e.occurrences >= 2)
    .sort((a, b) => b.occurrences - a.occurrences);
  if (repeated.length) recs.push(rec("rec.error",
    { name: repeated[0].title, count: repeated[0].occurrences }, "errors.html"));

  const active = tracks.filter((track) => track.state === "active");
  for (const track of active) {
    const mods = await getModules(track.id);
    const review = mods.find((m) => m.status === "needs_review");
    const going = mods.find((m) => m.status === "in_progress");
    const next = mods.find((m) => m.status === "not_started");
    const add = (key, mod) => recs.push(
      rec(key, { name: mod.name, track: track.name }, "roadmap.html"));
    if (review) add("rec.review", review);
    if (going) add("rec.going", going);
    else if (next) add("rec.start", next);
  }

    if (active.length) {
    const { ready, blocked } = await getReadyTopics(active.map((x) => x.id));
    if (blocked.length) {
      const b = blocked[0];
      recs.push({
        title: `"${b.name}" جاري، بس محتاج الأول: ${b.missing.slice(0, 3).join("، ")}`,
        reason: "الاعتماديات دي لسه مش متعلّمة خلّصتها. ده تنبيه بس، تقدر تكمّل، لكن غالبًا هتفهم أحسن لو رجعت لها.",
        link: "roadmap.html",
      });
    }
    if (ready.length) {
      const r = ready[0];
      recs.push({
        title: `جاهز تبدأ: "${r.name}" (${r.modules.name})`,
        reason: "كل الاعتماديات اللي قبله خلّصتها، أو مالوش اعتماديات.",
        link: "roadmap.html",
      });
    }
  }

  if (!active.length) {
    const first = TRACK_ORDER.map((slug) => tracks.find((track) => track.slug === slug))
      .find((track) => track && track.state !== "completed");
    if (first) recs.push(rec("rec.track", { name: first.name }, "roadmap.html"));
  }

  const skills = await listSkillStatus();
  const assessed = skills.filter((s) => s.latest).sort((a, b) => a.level - b.level);
  const skillName = (s) => (getLang() === "en" ? s.name : s.name_ar);

  if (assessed.length) {
    const w = assessed[0];
    recs.push(rec("rec.weak", {
      name: skillName(w),
      level: w.level,
      label: t(`level.${w.level}`),
      dim: t(`dim.${weakestDim(w.latest)[0]}`),
    }, "skills.html"));
  }
  const old = assessed.find((s) => Date.now() - new Date(s.latest.created_at) > 30 * 86400000);
  if (old) recs.push(rec("rec.old", { name: skillName(old) }, "skills.html"));
  if (!assessed.length) recs.push(rec("rec.first", {}, "skills.html"));

  return recs;
}