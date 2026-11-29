import { supabase } from "./supabase.js";
import { toDateStr } from "./analytics.service.js";
import { getSettings, DEFAULT_INTERVALS } from "./settings.service.js";
import { pendingDeletes, UNDO_MS } from "./pending.js";

const pending = pendingDeletes("pendingReviewDeletes", deleteReview);
export const scheduleDelete = pending.schedule;
export const undoDelete = pending.undo;
export { UNDO_MS };

export const RESULTS = { forgot: "نسيت", hard: "صعب", good: "كويس", easy: "سهل" };

// تاريخ بعد n يوم بتوقيت جهازك
function dayStr(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return toDateStr(d);
}

async function getSteps() {
  const settings = await getSettings();
  return settings?.review_intervals_days ?? DEFAULT_INTERVALS;
}

export async function dueReviews() {
  await pending.flush();
  const { data, error } = await supabase.from("review_schedule")
    .select("*").lte("review_date", dayStr(0)).order("review_date");
  if (error) throw error;
  return pending.visible(data);
}

export async function upcomingReviews(limit = 50) {
  await pending.flush();
  const { data, error } = await supabase.from("review_schedule")
    .select("*").gt("review_date", dayStr(0)).order("review_date").limit(limit);
  if (error) throw error;
  return pending.visible(data);
}

export async function listReviewLog(limit = 30) {
  const { data, error } = await supabase.from("review_log")
    .select("*").order("reviewed_at", { ascending: false }).limit(limit);
  if (error) throw error;
  return data;
}

export async function addReview(title, source_type = "manual", source_id = null, days = null) {
  const clean = title.trim();
  if (!clean) throw new Error("اكتب عنوان المراجعة");
  const interval = days ?? (await getSteps())[0];
  const { error } = await supabase.from("review_schedule")
    .insert({ title: clean, source_type, source_id, interval_days: interval, review_date: dayStr(interval) });
  if (error) throw error;
}

// جدولة يدوية بتاريخ محدد (بعد النهارده)
export async function addReviewOn(title, date, source_type = "manual", source_id = null) {
  const clean = title.trim();
  if (!clean) throw new Error("اكتب عنوان المراجعة");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || "")) throw new Error("اختار تاريخ");
  if (date <= dayStr(0)) throw new Error("التاريخ لازم يبقى بعد النهارده");
  const diff = Math.max(1, Math.round((new Date(date) - new Date(dayStr(0))) / 86400000));
  const { error } = await supabase.from("review_schedule")
    .insert({ title: clean, source_type, source_id, interval_days: diff, review_date: date });
  if (error) throw error;
}

// تغيير ميعاد مراجعة موجودة
export async function rescheduleReview(id, date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || "")) throw new Error("اختار تاريخ");
  const { error } = await supabase.from("review_schedule").update({ review_date: date }).eq("id", id);
  if (error) throw error;
}

export async function deleteReview(id) {
  const { error } = await supabase.from("review_schedule").delete().eq("id", id);
  if (error) throw error;
}

// result: forgot | hard | good | easy. confidence: 1-5 أو null
export async function submitReview(r, result, confidence = null) {
  if (!RESULTS[result]) throw new Error("النتيجة مش صحيحة");
  if (confidence !== null && !(Number.isInteger(confidence) && confidence >= 1 && confidence <= 5)) {
    throw new Error("الثقة من 1 لـ 5");
  }
  const steps = await getSteps();
  const last = steps.length - 1;
  // مكان الفترة الحالية، حتى لو غيّرت الفترات
  const i = Math.max(0, steps.filter((s) => s <= r.interval_days).length - 1);
  const next = {
    forgot: 0,
    hard: i,
    good: Math.min(i + 1, last),
    easy: Math.min(i + 2, last),
  }[result];
  const days = steps[next];

  // الحالة قبل التقييم، عشان نقدر نرجّعها
  const prev = {
    review_date: r.review_date, interval_days: r.interval_days, last_result: r.last_result,
    last_reviewed_at: r.last_reviewed_at, confidence: r.confidence,
  };
  const { error } = await supabase.from("review_schedule").update({
    last_result: result, last_reviewed_at: new Date().toISOString(),
    interval_days: days, review_date: dayStr(days), confidence,
  }).eq("id", r.id);
  if (error) throw error;
  // السجل تكملة، لو فشل ماينفعش يبوّظ المراجعة نفسها
  const log = await supabase.from("review_log")
    .insert({ review_id: r.id, title: r.title, result, confidence, prev })
    .select("id").single();
  return log.error ? null : log.data.id;
}

// بيرجّع المراجعة لحالتها قبل التقييم، ويمسح سطره من السجل
export async function undoResult(logId) {
  const log = await supabase.from("review_log").select("review_id, prev").eq("id", logId).single();
  if (log.error) throw log.error;
  const { review_id, prev } = log.data;
  if (!prev || !review_id) throw new Error("التقييم ده مالوش حالة سابقة محفوظة");

  const latest = await supabase.from("review_log").select("id")
    .eq("review_id", review_id).order("reviewed_at", { ascending: false }).limit(1).single();
  if (latest.error) throw latest.error;
  if (latest.data.id !== logId) throw new Error("المراجعة دي اتقيّمت تاني بعد كده، رجّع الأحدث الأول");

  const u = await supabase.from("review_schedule").update(prev).eq("id", review_id).select("id");
  if (u.error) throw u.error;
  if (!u.data.length) throw new Error("المراجعة دي مش موجودة");

  const d = await supabase.from("review_log").delete().eq("id", logId).select("id");
  if (d.error) throw d.error;
  if (!d.data.length) throw new Error("السطر ماتمسحش من السجل، اتأكد إنك شغّلت الـ SQL");
}

export async function deleteLogEntry(id) {
  const { error } = await supabase.from("review_log").delete().eq("id", id);
  if (error) throw error;
}

export async function clearReviewLog() {
  const { error } = await supabase.from("review_log").delete().not("id", "is", null);
  if (error) throw error;
}