import { supabase } from "./supabase.js";

export const DIMS = [
  ["conceptual", "الفهم النظري"],
  ["practical", "التطبيق العملي"],
  ["problem_solving", "حل المشكلات"],
  ["independent_exec", "التنفيذ باستقلالية"],
  ["retention", "الاحتفاظ بالمعلومة"],
];

export const LEVELS = ["لم يبدأ", "مبتدئ", "في تطور", "كفء", "متقدم", "محترف"];

// المستوى = أضعف بُعد. ولو الدليل بمساعدة أو نسخ، الحد الأقصى 2
export function levelOf(a) {
  const m = Math.min(...DIMS.map(([k]) => a[k]));
  return a.independent ? m : Math.min(m, 2);
}

export function weakestDim(a) {
  return DIMS.reduce((w, d) => (a[d[0]] < a[w[0]] ? d : w), DIMS[0]);
}

export async function listSkillStatus() {
  const [s, a] = await Promise.all([
    supabase.from("skills").select("*").order("sort_order"),
    supabase.from("user_skill_assessments").select("*").order("created_at", { ascending: false }),
  ]);
  if (s.error) throw s.error;
  if (a.error) throw a.error;
  return s.data.map((sk) => {
    const history = a.data.filter((x) => x.skill_id === sk.id);
    const latest = history[0] ?? null;
    const previous = history[1] ?? null;
    return {
      ...sk, history, latest,
      level: latest ? levelOf(latest) : 0,
      prevLevel: previous ? levelOf(previous) : null,
    };
  });
}

export async function addAssessment(skillId, a) {
  const { error } = await supabase.from("user_skill_assessments")
    .insert({ skill_id: skillId, ...a });
  if (error) throw error;
}