import { supabase } from "./supabase.js";
import { toDateStr } from "./analytics.service.js";
import { pendingDeletes, UNDO_MS } from "./pending.js";

export const PRIORITIES = { 1: "عالية", 2: "متوسطة", 3: "منخفضة" };
export const STATUSES = { todo: "لسه", doing: "شغّال عليها", done: "خلّصت", postponed: "مؤجلة" };

const SELECT = "*, lesson:lessons(title_ar), project:projects(name), skill:skills(name, name_ar)";

// ---------- حذف مع تراجع ----------
const pending = pendingDeletes("pendingTaskDeletes", deleteTask);
const flushDeletes = pending.flush;
const visible = pending.visible;
export const scheduleDelete = pending.schedule;
export const undoDelete = pending.undo;
export { UNDO_MS };

// مؤجلة لحد تاريخ لسه ماجاش = مخفية. لو التاريخ جه أو عدّى بتبقى عادية
export const isHidden = (t, today = toDateStr(new Date())) =>
  t.status === "postponed" && !!t.postponed_until && t.postponed_until > today;

// القايمة الرئيسية: غير done وغير المؤجلة لحد دلوقتي
export async function listTasks() {
  await flushDeletes();
  const { data, error } = await supabase.from("tasks").select(SELECT)
    .neq("status", "done").order("priority").order("created_at");
  if (error) throw error;
  const today = toDateStr(new Date());
  return visible(data).filter((t) => !isHidden(t, today));
}

// المؤجلة المخفية
export async function listPostponed() {
  await flushDeletes();
  const { data, error } = await supabase.from("tasks").select(SELECT)
    .eq("status", "postponed").order("postponed_until");
  if (error) throw error;
  const today = toDateStr(new Date());
  return visible(data).filter((t) => isHidden(t, today));
}

export async function listDone(limit = 20) {
  await flushDeletes();
  const { data, error } = await supabase.from("tasks").select(SELECT)
    .eq("status", "done").order("completed_at", { ascending: false }).limit(limit);
  if (error) throw error;
  return visible(data);
}



export async function addTask(title, priority = 2, extra = {}) {
  const clean = title.trim();
  if (!clean) throw new Error("اكتب عنوان المهمة");
  const { error } = await supabase.from("tasks").insert({ title: clean, priority, ...extra });
  if (error) throw error;
}

// fields: title, notes, priority, status, due_date, scheduled_date, lesson_id, project_id, skill_id
export async function updateTask(id, fields) {
  const patch = { ...fields };
  if ("title" in patch) {
    patch.title = patch.title.trim();
    if (!patch.title) throw new Error("العنوان مطلوب");
  }
  if ("priority" in patch && ![1, 2, 3].includes(Number(patch.priority))) throw new Error("الأولوية 1 أو 2 أو 3");
  if ("status" in patch) {
    if (!STATUSES[patch.status]) throw new Error("الحالة مش صحيحة");
    if (patch.status !== "postponed") patch.postponed_until = null;
    patch.completed_at = patch.status === "done" ? new Date().toISOString() : null;
  }
  const { error } = await supabase.from("tasks").update(patch).eq("id", id);
  if (error) throw error;
}

export async function completeTask(id) {
  const { error } = await supabase.from("tasks")
    .update({ status: "done", completed_at: new Date().toISOString(), postponed_until: null })
    .eq("id", id);
  if (error) throw error;
}

export async function reopenTask(id) {
  await updateTask(id, { status: "todo" });
}

// until: "YYYY-MM-DD". لازم بعد النهارده
export async function postponeTask(id, until) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(until || "")) throw new Error("اختار تاريخ");
  if (until <= toDateStr(new Date())) throw new Error("التاريخ لازم يبقى بعد النهارده");
  const { error } = await supabase.from("tasks")
    .update({ status: "postponed", postponed_until: until, completed_at: null })
    .eq("id", id);
  if (error) throw error;
}

// بيرجّع تاريخ بعد n يوم بتوقيت الجهاز
export function daysFromNow(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return toDateStr(d);
}

export async function deleteTask(id) {
  const { error } = await supabase.from("tasks").delete().eq("id", id);
  if (error) throw error;
}