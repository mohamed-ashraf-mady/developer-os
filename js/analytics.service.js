import { supabase } from "./supabase.js";
import { levelOf, weakestDim } from "./skills.service.js";

const DONE_STATES = ["completed", "mastered"];
/* ---------- التواريخ (بتوقيت جهازك) ---------- */
export function toDateStr(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseDateStr(text) {
  const [y, m, d] = text.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function getWeekRange(date = new Date()) {
  const y = date.getFullYear(), m = date.getMonth(), d = date.getDate();
  const sinceSaturday = (date.getDay() + 1) % 7;
  return {
    from: toDateStr(new Date(y, m, d - sinceSaturday)),
    to: toDateStr(new Date(y, m, d - sinceSaturday + 6)),
  };
}

export function getMonthRange(date = new Date()) {
  const y = date.getFullYear(), m = date.getMonth();
  return {
    from: toDateStr(new Date(y, m, 1)),
    to: toDateStr(new Date(y, m + 1, 0)),
  };
}

/* ---------- أدوات مساعدة ---------- */
function unwrap({ data, error }) {
  if (error) throw error;
  return data;
}

// Supabase بيرجّع 1000 صف بالكتير، فبنجيب على دفعات
async function fetchAll(buildQuery) {
  const size = 1000;
  const rows = [];
  for (let start = 0; ; start += size) {
    const data = unwrap(await buildQuery().range(start, start + size - 1));
    rows.push(...data);
    if (data.length < size) return rows;
  }
}

async function fetchByIds(table, columns, ids) {
  if (ids.length === 0) return [];
  return unwrap(await supabase.from(table).select(columns).in("id", ids));
}

// صافي التغيير لكل عنصر: كان إيه في الأول وبقى إيه في الآخر
function netChanges(events, type) {
  const map = new Map();
  for (const e of events) {
    if (e.event_type !== type) continue;
    const item = map.get(e.ref_id);
    if (item) item.to = e.new_value;
    else map.set(e.ref_id, { id: e.ref_id, from: e.old_value, to: e.new_value });
  }
  return [...map.values()].filter((c) => c.from !== c.to);
}

/* ---------- التلخيص ---------- */
function summarizeStudy(sessions) {
  const byDay = {};
  const bySubject = {};
  let totalMin = 0;
  for (const s of sessions) {
    const minutes = s.duration_min ?? 0;
    const day = toDateStr(new Date(s.started_at));
    const subject = s.subject || "بدون عنوان";
    totalMin += minutes;
    byDay[day] = (byDay[day] ?? 0) + minutes;
    bySubject[subject] = (bySubject[subject] ?? 0) + minutes;
  }
  const rated = sessions.filter((s) => s.productivity != null);
  const avgProductivity = rated.length
    ? rated.reduce((sum, s) => sum + s.productivity, 0) / rated.length
    : null;
  return {
    sessions: sessions.length,
    totalMin,
    activeDays: Object.keys(byDay).length,
    avgProductivity,
    byDay,
    bySubject,
  };
}

function summarizeExercises(attempts) {
  const successes = attempts.filter((a) => a.success);
  const independent = successes.filter((a) => a.help_used === "none").length;
  return {
    attempts: attempts.length,
    successes: successes.length,
    independent,
    assisted: successes.length - independent,
    successRate: attempts.length ? successes.length / attempts.length : null,
  };
}

function summarizeReviews(events) {
  const result = { total: 0, forgot: 0, hard: 0, good: 0, easy: 0 };
  for (const e of events) {
    if (e.event_type !== "review") continue;
    result.total += 1;
    result[e.new_value] += 1;
  }
  return result;
}

function summarizeSkills(rows, start) {
  const map = new Map();
  for (const row of rows) {
    const item = map.get(row.skill_id) ??
      { skillId: row.skill_id, skill: row.skills, previous: null, current: null };
    if (new Date(row.created_at) < start) {
      item.previous = levelOf(row);
    } else {
      item.current = levelOf(row);
      item.weakest = weakestDim(row)[1];
    }
    map.set(row.skill_id, item);
  }
  return [...map.values()].filter((s) => s.current !== null);
}

async function summarizeErrors(events, newErrors) {
  const counts = new Map();
  for (const e of events) {
    if (e.event_type !== "error_repeat") continue;
    const added = Number(e.new_value) - Number(e.old_value);
    counts.set(e.ref_id, (counts.get(e.ref_id) ?? 0) + added);
  }
  const rows = await fetchByIds("error_journal", "id, title", [...counts.keys()]);
  const titles = new Map(rows.map((r) => [r.id, r.title]));
  return {
    added: newErrors.length,
    resolved: netChanges(events, "error_resolved").filter((c) => c.to === "true").length,
    repeated: [...counts]
      .map(([id, count]) => ({ id, count, title: titles.get(id) ?? "خطأ محذوف" }))
      .sort((a, b) => b.count - a.count),
  };
}

async function summarizeProjects(entries, taskChanges) {
  const tasks = await fetchByIds("project_tasks", "id, project_id", taskChanges.map((c) => c.id));
  const ids = [...new Set([...entries, ...tasks].map((row) => row.project_id))];
  const projects = await fetchByIds("projects", "id, name, stage", ids);
  const taskStatus = {};
  for (const c of taskChanges) taskStatus[c.to] = (taskStatus[c.to] ?? 0) + 1;
  return { progressed: projects, entries, taskStatus };
}

/* ---------- التقرير ---------- */
export async function getReport(from, to) {
  if (!from || !to) throw new Error("اختار تاريخ البداية والنهاية");
  if (from > to) throw new Error("تاريخ البداية بعد تاريخ النهاية");

  const start = parseDateStr(from);
  const end = parseDateStr(to);
  end.setDate(end.getDate() + 1); // أول لحظة بعد آخر يوم

  const inRange = (table, columns, dateColumn) =>
    supabase.from(table).select(columns)
      .gte(dateColumn, start.toISOString())
      .lt(dateColumn, end.toISOString())
      .order(dateColumn)
      .order("id");

  const [sessions, tasks, events, attempts, newErrors, entries, assessments, milestones] =
    await Promise.all([
      fetchAll(() => inRange("study_sessions", "*", "started_at").not("ended_at", "is", null)),
      fetchAll(() => inRange("tasks", "id, title, completed_at", "completed_at").eq("status", "done")),
      fetchAll(() => inRange("activity_log", "*", "created_at")),
      fetchAll(() => inRange("exercise_attempts", "*", "created_at")),
      fetchAll(() => inRange("error_journal", "id, title", "created_at")),
      fetchAll(() => inRange("project_entries", "*", "created_at")),
      fetchAll(() => supabase.from("user_skill_assessments").select("*, skills(*)")
        .lt("created_at", end.toISOString()).order("created_at").order("id")),
      fetchAll(() => supabase.from("milestones").select("*")
        .gte("achieved_at", from).lte("achieved_at", to).order("achieved_at").order("id")),
    ]);

  const topics = netChanges(events, "topic_status");
  const modules = netChanges(events, "module_status");
  const newlyDone = (c) => DONE_STATES.includes(c.to) && !DONE_STATES.includes(c.from);

  return {
    from,
    to,
    study: summarizeStudy(sessions),
    tasksDone: tasks,
    learning: {
      topicsDone: topics.filter(newlyDone).length,
      modulesDone: modules.filter(newlyDone).length,
      needsReview: [...topics, ...modules].filter((c) => c.to === "needs_review").length,
    },
    reviews: summarizeReviews(events),
    exercises: summarizeExercises(attempts),
    skills: summarizeSkills(assessments, start),
    errors: await summarizeErrors(events, newErrors),
    projects: await summarizeProjects(entries, netChanges(events, "project_task_status")),
    milestones,
  };
}

/* ---------- المراجعة الأسبوعية ---------- */
export async function getWeeklyReview(weekStart) {
  return unwrap(await supabase.from("weekly_reviews")
    .select("*").eq("week_start", weekStart).maybeSingle());
}

export async function saveWeeklyReview({ weekStart, wins, difficulties, nextFocus, snapshot }) {
  return unwrap(await supabase.from("weekly_reviews")
    .upsert(
      { week_start: weekStart, wins, difficulties, next_focus: nextFocus, snapshot },
      { onConflict: "user_id,week_start" }
    )
    .select().single());
}

/* ---------- الإنجازات ---------- */
export async function listMilestones() {
  return unwrap(await supabase.from("milestones")
    .select("*").order("created_at", { ascending: false }));
}

export async function addMilestone({ title, description, targetDate }) {
  return unwrap(await supabase.from("milestones")
    .insert({ title: title.trim(), description, target_date: targetDate || null })
    .select().single());
}

export async function achieveMilestone(id, { date, evidence }) {
  if ((evidence ?? "").trim().length < 10) throw new Error("اكتب دليل 10 حروف على الأقل");
  return unwrap(await supabase.from("milestones")
    .update({ achieved_at: date || toDateStr(new Date()), evidence_note: evidence.trim() })
    .eq("id", id).select().single());
}

export async function deleteMilestone(id) {
  unwrap(await supabase.from("milestones").delete().eq("id", id));
}