import { supabase } from "./supabase.js";
import { listTracks, getModules, getSkillEvidence } from "./roadmap.service.js";
import { listSkillStatus, weakestDim, LEVELS } from "./skills.service.js";
import { listMilestones, toDateStr } from "./analytics.service.js";
import { getSettings } from "./settings.service.js";
import { minutesLastDays, minutesThisMonth } from "./sessions.service.js";
import { listTasks } from "./tasks.service.js";
import { listLessons } from "./lessons.service.js";
import { listAssessments } from "./assessments.service.js";
function unwrap({ data, error }) {
  if (error) throw error;
  return data;
}

export async function todayTarget() {
  const [settings, minutes] = await Promise.all([getSettings(), minutesLastDays(1)]);
  const target = settings?.daily_study_target_min ?? 0;
  if (!target) return [];
  return [{ text: `النهارده: ${minutes} من ${target} دقيقة`, value: minutes, max: target }];
}

export async function currentFocus() {
  const active = (await listTracks()).filter((t) => t.state === "active");
  return Promise.all(active.map(async (track) => {
    const mods = await getModules(track.id);
    const done = mods.filter((m) => ["completed", "mastered"].includes(m.status)).length;
    const mastered = mods.filter((m) => m.status === "mastered").length;
    const going = mods.filter((m) => m.status === "in_progress").map((m) => m.name);
    return `${track.name}: خلصت ${done} من ${mods.length} موديول (متقن: ${mastered}) | شغال على: ${going.join("، ") || "لسه مفيش"}`;
  }));
}

export async function weakSkills() {
  return (await listSkillStatus())
    .filter((s) => s.latest)
    .sort((a, b) => a.level - b.level)
    .slice(0, 3)
    .map((s) => `${s.name_ar}: ${LEVELS[s.level]} | أضعف بُعد: ${weakestDim(s.latest)[1]}`);
}

export async function recentAssessments() {
  return (await listSkillStatus())
    .filter((s) => s.latest)
    .sort((a, b) => b.latest.created_at.localeCompare(a.latest.created_at))
    .slice(0, 3)
    .map((s) => {
      const change = s.prevLevel === null
        ? `أول تقييم: ${LEVELS[s.level]}`
        : `من ${LEVELS[s.prevLevel]} لـ ${LEVELS[s.level]}`;
      return `${s.name_ar}: ${change} | الدليل: ${s.latest.evidence_note}`;
    });
}

export async function upcomingReviews() {
  const rows = unwrap(await supabase.from("review_schedule")
    .select("title, review_date").gt("review_date", toDateStr(new Date()))
    .order("review_date").limit(5));
  return rows.map((r) => `${r.review_date}: ${r.title}`);
}

export async function activeProjects() {
  const rows = unwrap(await supabase.from("projects")
    .select("name, stage").neq("status", "completed")
    .order("updated_at", { ascending: false }).limit(5));
  return rows.map((p) => `${p.name} | المرحلة: ${p.stage}`);
}

export async function openErrors() {
  const rows = unwrap(await supabase.from("error_journal")
    .select("title, occurrences").eq("resolved", false)
    .order("updated_at", { ascending: false }).limit(5));
  return rows.map((e) => `${e.title} | اتكرر ${e.occurrences} مرة`);
}

export async function achievedMilestones() {
  return (await listMilestones())
    .filter((m) => m.achieved_at)
    .sort((a, b) => b.achieved_at.localeCompare(a.achieved_at))
    .slice(0, 3)
    .map((m) => `${m.achieved_at}: ${m.title}`);
}

export async function studyTime() {
  const [week, month] = await Promise.all([minutesLastDays(7), minutesThisMonth()]);
  return [`آخر 7 أيام: ${week} دقيقة | الشهر ده: ${month} دقيقة`];
}

// عدد المواضيع المخلّصة في التراكات المفعّلة بس. أعداد حقيقية، مش نسبة جاهزية
export async function overallProgress() {
  const active = (await listTracks()).filter((t) => t.state === "active");
  if (!active.length) return [];
  const ids = active.map((t) => t.id);

  const rows = [];
  for (let start = 0; ; start += 1000) {
    const { data, error } = await supabase.from("topics")
      .select("id, modules!inner(track_id)").in("modules.track_id", ids)
      .order("id").range(start, start + 999);
    if (error) throw error;
    rows.push(...data);
    if (data.length < 1000) break;
  }
  const prog = unwrap(await supabase.from("user_topic_progress")
    .select("topic_id, status").in("status", ["completed", "mastered"]));
  const doneIds = new Set(prog.map((p) => p.topic_id));
  const done = rows.filter((r) => doneIds.has(r.id)).length;
  return [{ text: `خلّصت ${done} من ${rows.length} موضوع في التراكات المفعّلة`, value: done, max: rows.length }];
}

// متقنة = تقييم مستقل + (اختبار مستقل أو تمرين مستقل). مفيش اختيار يدوي
export async function masteredSkills() {
  const skills = await listSkillStatus();
  const withEvidence = await getSkillEvidence(skills.map((s) => s.id));
  return skills.filter((s) => withEvidence.has(s.id))
    .map((s) => `${s.name_ar}: ${LEVELS[s.level] ?? "-"}`);
}

export async function todayTasks() {
  const today = toDateStr(new Date());
  return (await listTasks())
    .filter((t) => t.scheduled_date === today || (t.due_date && t.due_date <= today))
    .slice(0, 5)
    .map((t) => `${t.title}${t.due_date ? ` | تسليم: ${t.due_date}` : ""}`);
}

export async function recentQuizzes() {
  return (await listAssessments())
    .filter((a) => a.last)
    .sort((a, b) => b.last.submitted_at.localeCompare(a.last.submitted_at))
    .slice(0, 3)
    .map((a) => `${a.title}: ${a.last.score_pct}% | ${a.last.help_used === "none" ? "مستقل" : "بمساعدة"}`);
}

export async function activeLessons() {
  return (await listLessons())
    .filter((l) => l.sectionsDone > 0 && !l.completed)
    .slice(0, 5)
    .map((l) => `${l.title_ar}: ${l.sectionsDone} من ${l.sectionsTotal} أقسام`);
}