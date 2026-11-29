import { supabase } from "./supabase.js";
import { addReview } from "./reviews.service.js";
import { pendingDeletes, UNDO_MS } from "./pending.js";

const pending = pendingDeletes("pendingErrorDeletes", deleteError);
export const scheduleDelete = pending.schedule;
export const undoDelete = pending.undo;
export { UNDO_MS };

const SELECT = "*, skill:skills(name, name_ar), lesson:lessons(title_ar)";

export async function listErrors() {
  await pending.flush();
  const { data, error } = await supabase.from("error_journal")
    .select(SELECT).order("resolved").order("occurrences", { ascending: false });
  if (error) throw error;
  return pending.visible(data);
}

// e ممكن يشيل skill_id و lesson_id (اختياريين)
export async function addError(e) {
  if (!e.title || !e.title.trim()) throw new Error("اكتب عنوان الخطأ");
  const { data, error } = await supabase.from("error_journal")
    .insert(e).select().single();
  if (error) throw error;
  await addReview("راجع الخطأ: " + e.title, "error", data.id, 1);
}

// fields: title, language, category, error_message, root_cause, correct_solution, code_snippet, skill_id, lesson_id
export async function updateError(id, fields) {
  const patch = { ...fields };
  if ("title" in patch) {
    patch.title = patch.title.trim();
    if (!patch.title) throw new Error("العنوان مطلوب");
  }
  const { error } = await supabase.from("error_journal").update(patch).eq("id", id);
  if (error) throw error;
}

export async function repeatError(e) {
  const { error } = await supabase.from("error_journal")
    .update({ occurrences: e.occurrences + 1, resolved: false }).eq("id", e.id);
  if (error) throw error;
}

export async function resolveError(id) {
  const { error } = await supabase.from("error_journal")
    .update({ resolved: true }).eq("id", id);
  if (error) throw error;
}

export async function reopenError(id) {
  const { error } = await supabase.from("error_journal")
    .update({ resolved: false }).eq("id", id);
  if (error) throw error;
}

export async function deleteError(id) {
  const { error } = await supabase.from("error_journal").delete().eq("id", id);
  if (error) throw error;
}

// فلترة في الصفحة. filters: { language, category, skillId, status: "" | "open" | "resolved", repeated: bool }
export function filterErrors(list, f) {
  return list.filter((e) =>
    (!f.language || (e.language ?? "").toLowerCase() === f.language.toLowerCase()) &&
    (!f.category || (e.category ?? "").toLowerCase() === f.category.toLowerCase()) &&
    (!f.skillId || e.skill_id === f.skillId) &&
    (f.status !== "open" || !e.resolved) &&
    (f.status !== "resolved" || e.resolved) &&
    (!f.repeated || e.occurrences >= 2));
}

// أكتر المهارات فيها أخطاء متكررة غير محلولة، كأعداد بس
export function repeatedBySkill(list) {
  const by = {};
  for (const e of list) {
    if (e.resolved || e.occurrences < 2) continue;
    const n = e.skill?.name_ar || e.skill?.name || "بدون مهارة";
    by[n] = (by[n] || 0) + 1;
  }
  return Object.entries(by).sort((a, b) => b[1] - a[1]);
}