import { supabase } from "./supabase.js";
import { pendingDeletes, UNDO_MS } from "./pending.js";

const pending = pendingDeletes("pendingSessionDeletes", deleteSession);
export const scheduleDelete = pending.schedule;
export const undoDelete = pending.undo;
export { UNDO_MS };

export const ACTIVITY_TYPES = {
  study: "مذاكرة", practice: "تمارين", project: "مشروع", review: "مراجعة", other: "حاجة تانية",
};

export async function getActiveSession() {
  await pending.flush();
  const { data, error } = await supabase
    .from("study_sessions").select("*")
    .is("ended_at", null).limit(1);
  if (error) throw error;
  return data[0] ?? null;
}

export async function startSession(subject, activity_type = "study") {
  const clean = subject.trim();
  if (!clean) throw new Error("اكتب موضوع الجلسة");
  if (!ACTIVITY_TYPES[activity_type]) throw new Error("نوع النشاط مش صحيح");
  const { error } = await supabase.from("study_sessions")
    .insert({ subject: clean, activity_type, started_at: new Date().toISOString() });
  if (error) throw error;
}

// productivity و notes اختياريين
export async function stopSession(id, productivity = null, notes = null) {
  const patch = { ended_at: new Date().toISOString(), productivity };
  if (notes && notes.trim()) patch.notes = notes.trim();
  const { error } = await supabase.from("study_sessions").update(patch).eq("id", id);
  if (error) throw error;
}

export async function listSessions({ type = "", limit = 100 } = {}) {
  await pending.flush();
  let q = supabase.from("study_sessions").select("*")
    .not("ended_at", "is", null)
    .order("started_at", { ascending: false }).limit(limit);
  if (type) q = q.eq("activity_type", type);
  const { data, error } = await q;
  if (error) throw error;
  return pending.visible(data);
}

// الأوقات مش بتتعدّل، بس الباقي
export async function updateSession(id, { subject, activity_type, productivity, notes }) {
  const patch = {};
  if (subject !== undefined) {
    patch.subject = subject.trim();
    if (!patch.subject) throw new Error("الموضوع مطلوب");
  }
  if (activity_type !== undefined) {
    if (!ACTIVITY_TYPES[activity_type]) throw new Error("نوع النشاط مش صحيح");
    patch.activity_type = activity_type;
  }
  if (productivity !== undefined) {
    if (productivity !== null && !(Number.isInteger(productivity) && productivity >= 1 && productivity <= 5)) {
      throw new Error("الإنتاجية من 1 لـ 5");
    }
    patch.productivity = productivity;
  }
  if (notes !== undefined) patch.notes = notes && notes.trim() ? notes.trim() : null;
  const { error } = await supabase.from("study_sessions").update(patch).eq("id", id);
  if (error) throw error;
}

export async function deleteSession(id) {
  const { error } = await supabase.from("study_sessions").delete().eq("id", id);
  if (error) throw error;
}

export async function minutesLastDays(days) {
  const now = new Date();
  // من 12 بالليل في أول يوم في المدة، بتوقيت جهازك
  const from = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (days - 1));
  const { data, error } = await supabase
    .from("study_sessions").select("duration_min")
    .gte("started_at", from.toISOString()).not("duration_min", "is", null);
  if (error) throw error;
  return data.reduce((sum, s) => sum + s.duration_min, 0);
}

// دقايق من أول الشهر (بتوقيت جهازك)
export async function minutesThisMonth() {
  const now = new Date();
  const from = new Date(now.getFullYear(), now.getMonth(), 1);
  const { data, error } = await supabase
    .from("study_sessions").select("duration_min")
    .gte("started_at", from.toISOString()).not("duration_min", "is", null);
  if (error) throw error;
  return data.reduce((sum, s) => sum + s.duration_min, 0);
}