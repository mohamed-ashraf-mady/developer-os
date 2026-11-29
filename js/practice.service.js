import { supabase } from "./supabase.js";

export const CATEGORIES = {
  programming: "برمجة", oop: "OOP", "data-structures": "هياكل بيانات", algorithms: "خوارزميات",
  sql: "SQL", "db-design": "تصميم داتابيز", debugging: "Debugging", "system-design": "تصميم أنظمة",
  networking: "شبكات", security: "أمن", python: "Python", ai: "AI",
};
export const HELP = { none: "بدون مساعدة", hint: "بتلميح", solution: "بعد ما شفت الحل", copied: "نسخت حل" };

// الفوز المستقل الوحيد اللي بيتحسب إتقان
export const isIndependentWin = (t) => t.success && t.help_used === "none";

export async function listExercises() {
  const [e, a] = await Promise.all([
    supabase.from("exercises").select("*").order("created_at", { ascending: false }),
    supabase.from("exercise_attempts").select("*").order("attempt_no"),
  ]);
  if (e.error) throw e.error;
  if (a.error) throw a.error;
  return e.data.map((x) => ({ ...x, attempts: a.data.filter((t) => t.exercise_id === x.id) }));
}

export async function addExercise(x) {
  const { error } = await supabase.from("exercises").insert(x);
  if (error) throw error;
}

export async function deleteExercise(id) {
  const { error } = await supabase.from("exercises").delete().eq("id", id);
  if (error) throw error;
}

export async function addAttempt(ex, a) {
  const { error } = await supabase.from("exercise_attempts")
    .insert({ exercise_id: ex.id, attempt_no: ex.attempts.length + 1, ...a });
  if (error) throw error;
}

export function stats(list, skillNames) {
  const attempts = list.flatMap((e) => e.attempts);
  const wins = attempts.filter((t) => t.success).length;
  const indep = attempts.filter(isIndependentWin).length;
  const solved = list.filter((e) => e.attempts.some((t) => t.success)).length;
  const independentSolved = list.filter((e) => e.attempts.some(isIndependentWin)).length;

  const errs = {};
  for (const t of attempts) {
    const k = (t.error_details || "").trim().toLowerCase();
    if (!t.success && k) errs[k] = (errs[k] || 0) + 1;
  }
  const bySkill = {};
  for (const e of list) {
    const n = skillNames[e.skill_id] ?? "بدون مهارة";
    bySkill[n] = (bySkill[n] || 0) + 1;
  }
  return {
    total: list.length, solved, independentSolved, unsolved: list.length - solved,
    attempts: attempts.length,
    successRate: attempts.length ? Math.round((wins / attempts.length) * 100) : null,
    independentRate: attempts.length ? Math.round((indep / attempts.length) * 100) : null,
    repeated: Object.entries(errs).filter(([, c]) => c >= 2).sort((a, b) => b[1] - a[1]),
    byDifficulty: [1, 2, 3].map((d) => list.filter((e) => e.difficulty === d).length),
    bySkill,
  };
}