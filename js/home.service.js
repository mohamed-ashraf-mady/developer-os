import { supabase } from "./supabase.js";
import { listTasks } from "./tasks.service.js";
import { listLessons } from "./lessons.service.js";
import { dueReviews } from "./reviews.service.js";
import { getActiveSession } from "./sessions.service.js";

// داتا كارت "تعمل إيه دلوقتي"
export async function nowData() {
  const [reviews, tasks, lessons, session] = await Promise.all([
    dueReviews(), listTasks(), listLessons(), getActiveSession(),
  ]);

  // أقرب مهمة: الأقدم تاريخًا، واللي من غير تاريخ في الآخر (حسب الأولوية)
  const dateOf = (t) => [t.due_date, t.scheduled_date].filter(Boolean).sort()[0] ?? "9999-12-31";
  const first = [...tasks].sort((a, b) => dateOf(a).localeCompare(dateOf(b)))[0];
  const task = first
    ? { ...first, date: dateOf(first) === "9999-12-31" ? null : dateOf(first) }
    : null;

  // الدرس اللي وقفت عنده: بدأته وماخلصش، والأحدث نشاطًا
  const lesson = lessons
    .filter((l) => l.progress && !l.completed)
    .sort((a, b) => new Date(b.progress.last_activity_at) - new Date(a.progress.last_activity_at))[0] ?? null;

  return { reviews, task, lesson, session };
}

export async function weekActivity() {
  const days = [...Array(7)].map((_, i) => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - (6 - i));
    return { date: d, minutes: 0 };
  });
  const { data, error } = await supabase.from("study_sessions")
    .select("started_at, duration_min").gte("started_at", days[0].date.toISOString());
  if (error) throw error;
  for (const s of data) {
    const key = new Date(s.started_at).toDateString();
    const day = days.find((d) => d.date.toDateString() === key);
    if (day) day.minutes += s.duration_min || 0;
  }
  return days;
}

export async function dailyTarget() {
  const { data, error } = await supabase.from("user_settings")
    .select("daily_study_target_min").maybeSingle();
  if (error) throw error;
  return data?.daily_study_target_min || 0;
}

async function count(query) {
  const { count, error } = await query;
  if (error) throw error;
  return count || 0;
}
const head = (table) => supabase.from(table).select("*", { count: "exact", head: true });

export const openTasksCount = () => count(head("tasks").in("status", ["todo", "doing"]));
export const openErrorsCount = () => count(head("error_journal").eq("resolved", false));