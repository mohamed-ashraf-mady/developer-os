import { supabase } from "./supabase.js";

export const DIMENSIONS = {
  conceptual: "فهم مفاهيمي",
  practical: "تطبيق عملي",
  problem_solving: "حل مشكلات",
  independent_exec: "تنفيذ مستقل",
  retention: "احتفاظ بالمعلومة",
};
export const QUESTION_TYPES = {
  single: "اختيار واحد", multiple: "أكتر من اختيار", true_false: "صح / غلط",
};
const HELP_VALUES = ["none", "hint", "solution", "copied"];

// المحاولة المستقلة الوحيدة اللي تتحسب دليل: اتسلّمت وبدون أي مساعدة
export const isIndependentAttempt = (a) => !!a.submitted_at && a.help_used === "none";

// ---------- قراءة وفحص الـ JSON ----------
export function parseAssessmentJson(text) {
  const clean = String(text).trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  let data;
  try { data = JSON.parse(clean); }
  catch (e) { throw new Error("الـ JSON مش صحيح: " + e.message); }
  if (Array.isArray(data) && data.length === 1) data = data[0];
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("لازم يبقى object واحد فيه title و questions");
  }
  const title = String(data.title ?? "").trim();
  if (!title) throw new Error("العنوان (title) مطلوب");
  if (!Array.isArray(data.questions) || data.questions.length === 0) {
    throw new Error("لازم يبقى فيه سؤال واحد على الأقل في questions");
  }
  const difficulty = Number(data.difficulty ?? 2);
  if (![1, 2, 3].includes(difficulty)) throw new Error("difficulty لازم 1 أو 2 أو 3");
  const limit = data.time_limit_min == null ? null : Number(data.time_limit_min);
  if (limit !== null && !(Number.isInteger(limit) && limit >= 1 && limit <= 600)) {
    throw new Error("time_limit_min لازم رقم صحيح من 1 لـ 600");
  }

  const questions = data.questions.map((q, i) => {
    const n = i + 1;
    const question_text = String(q?.question ?? "").trim();
    if (!question_text) throw new Error(`سؤال ${n}: نص السؤال (question) مطلوب`);
    if (!Array.isArray(q.options) || q.options.length < 2 || q.options.length > 8) {
      throw new Error(`سؤال ${n}: لازم من 2 لـ 8 اختيارات`);
    }
    // الاختيار نص عادي، أو { text, correct } (الصيغة القديمة)
    const options = q.options.map((o, j) => {
      const isObj = o && typeof o === "object";
      const option_text = String(isObj ? o.text ?? "" : o ?? "").trim();
      if (!option_text) throw new Error(`سؤال ${n}، اختيار ${j + 1}: النص فاضي`);
      return { option_text, is_correct: isObj && o.correct === true };
    });
    // answer: رقم الاختيار الصح (من 1)، أو قايمة أرقام لو أكتر من إجابة
    if (q.answer != null) {
      const ans = (Array.isArray(q.answer) ? q.answer : [q.answer]).map(Number);
      if (ans.some((a) => !Number.isInteger(a) || a < 1 || a > options.length)) {
        throw new Error(`سؤال ${n}: answer لازم رقم من 1 لـ ${options.length}`);
      }
      options.forEach((o, j) => { o.is_correct = ans.includes(j + 1); });
    }
    const correctCount = options.filter((o) => o.is_correct).length;
    const question_type = q.type ?? (correctCount > 1 ? "multiple" : "single");
    if (!QUESTION_TYPES[question_type]) throw new Error(`سؤال ${n}: type لازم single أو multiple أو true_false`);
    if (question_type === "true_false" && options.length !== 2) {
      throw new Error(`سؤال ${n}: صح/غلط لازم اختيارين بالظبط`);
    }
    if (question_type !== "multiple" && correctCount !== 1) {
      throw new Error(`سؤال ${n}: لازم إجابة صحيحة واحدة بالظبط (اكتب answer)`);
    }
    if (question_type === "multiple" && correctCount < 1) {
      throw new Error(`سؤال ${n}: لازم إجابة صحيحة واحدة على الأقل`);
    }
    const dimension = q.dimension ?? "conceptual";
    if (!DIMENSIONS[dimension]) throw new Error(`سؤال ${n}: dimension مش من الخمسة المعروفين`);
    const explanation = String(q.explanation ?? "").trim() || null;
    return { question_text, question_type, dimension, explanation, options };
  });

  return {
    title,
    description: String(data.description ?? "").trim() || null,
    skill_slug: data.skill_slug ? String(data.skill_slug).trim() : null,
    difficulty,
    time_limit_min: limit,
    questions,
  };
}

// ---------- حفظ ----------
// skillId (اختياري) بيغلب skill_slug اللي في الـ JSON
export async function importAssessment(parsed, skillId = null) {
  let skill_id = skillId;
  if (!skill_id && parsed.skill_slug) {
    const { data, error } = await supabase.from("skills")
      .select("id").eq("slug", parsed.skill_slug).maybeSingle();
    if (error) throw error;
    if (!data) throw new Error(`المهارة "${parsed.skill_slug}" مش موجودة`);
    skill_id = data.id;
  }

  const { data: head, error: e1 } = await supabase.from("assessments").insert({
    title: parsed.title, description: parsed.description, skill_id,
    difficulty: parsed.difficulty, time_limit_min: parsed.time_limit_min,
  }).select().single();
  if (e1) throw e1;

  try {
    const qs = [];
    const opts = [];
    parsed.questions.forEach((q, i) => {
      const id = crypto.randomUUID();
      qs.push({
        id, assessment_id: head.id, question_text: q.question_text,
        question_type: q.question_type, dimension: q.dimension,
        explanation: q.explanation, sort_order: i + 1,
      });
      q.options.forEach((o, j) => opts.push({
        question_id: id, option_text: o.option_text,
        is_correct: o.is_correct, sort_order: j + 1,
      }));
    });
    const r1 = await supabase.from("assessment_questions").insert(qs);
    if (r1.error) throw r1.error;
    const r2 = await supabase.from("assessment_options").insert(opts);
    if (r2.error) throw r2.error;
  } catch (err) {
    // مفيش transaction من الفرونت، فبنمسح الاختبار الناقص (والباقي بيتمسح cascade)
    await supabase.from("assessments").delete().eq("id", head.id);
    throw err;
  }
  return head;
}

// ---------- قراءة ----------
export async function listAssessments() {
  const [a, t] = await Promise.all([
    supabase.from("assessments")
      .select("*, skill:skills(name, name_ar), assessment_questions(count)")
      .eq("archived", false)
      .order("created_at", { ascending: false }),
    supabase.from("assessment_attempts")
      .select("id, assessment_id, started_at, submitted_at, score_pct, help_used")
      .not("submitted_at", "is", null)
      .order("submitted_at", { ascending: false }),
  ]);
  if (a.error) throw a.error;
  if (t.error) throw t.error;
  return a.data.map((x) => {
    const attempts = t.data.filter((r) => r.assessment_id === x.id);
    return {
      ...x,
      questionCount: x.assessment_questions?.[0]?.count ?? 0,
      attempts,
      last: attempts[0] ?? null,
    };
  });
}

export async function getAssessment(id) {
  const { data, error } = await supabase.from("assessments")
    .select("*, skill:skills(name, name_ar), assessment_questions(*, assessment_options(*))")
    .eq("id", id).single();
  if (error) throw error;
  const questions = (data.assessment_questions ?? [])
    .map(({ assessment_options, ...q }) => ({
      ...q,
      options: [...(assessment_options ?? [])].sort((x, y) => x.sort_order - y.sort_order),
    }))
    .sort((x, y) => x.sort_order - y.sort_order);
  const { assessment_questions, ...head } = data;
  return { ...head, questions };
}

export async function listAttempts(assessmentId) {
  const { data, error } = await supabase.from("assessment_attempts")
    .select("*").eq("assessment_id", assessmentId)
    .not("submitted_at", "is", null)
    .order("submitted_at", { ascending: false });
  if (error) throw error;
  return data;
}

export async function getAttemptAnswers(attemptId) {
  const { data, error } = await supabase.from("assessment_answers")
    .select("*").eq("attempt_id", attemptId);
  if (error) throw error;
  return data;
}

// ---------- محاولة ----------
export async function startAttempt(assessmentId) {
  const { data, error } = await supabase.from("assessment_attempts")
    .insert({ assessment_id: assessmentId }).select().single();
  if (error) throw error;
  return data;
}

const sameSet = (a, b) => a.length === b.length && a.every((x) => b.includes(x));

// answers = { [questionId]: [optionId, ...] }. السؤال اللي ماتجاوبش بيتحسب غلط
export function gradeAttempt(assessment, answers) {
  const byDimension = {};
  const rows = assessment.questions.map((q) => {
    const selected = answers[q.id] ?? [];
    const correctIds = q.options.filter((o) => o.is_correct).map((o) => o.id);
    const ok = selected.length > 0 && sameSet(selected, correctIds);
    const d = (byDimension[q.dimension] ??= { correct: 0, total: 0 });
    d.total++;
    if (ok) d.correct++;
    return { question_id: q.id, selected_option_ids: selected, is_correct: ok };
  });
  const correct = rows.filter((r) => r.is_correct).length;
  const total = rows.length;
  return {
    rows, correct, total, byDimension,
    scorePct: total ? Math.round((correct / total) * 10000) / 100 : 0,
  };
}

export async function submitAttempt(attempt, assessment, answers, { helpUsed = "none", reflection = null } = {}) {
  if (!HELP_VALUES.includes(helpUsed)) throw new Error("قيمة المساعدة مش صحيحة");
  const g = gradeAttempt(assessment, answers);

  const r1 = await supabase.from("assessment_answers")
    .insert(g.rows.map((r) => ({ attempt_id: attempt.id, ...r })));
  if (r1.error) throw r1.error;

  const minutes = Math.max(0, Math.round((Date.now() - new Date(attempt.started_at).getTime()) / 60000));
  const r2 = await supabase.from("assessment_attempts").update({
    submitted_at: new Date().toISOString(),
    duration_min: minutes,
    score_pct: g.scorePct,
    help_used: helpUsed,
    reflection: reflection?.trim() || null,
  }).eq("id", attempt.id).is("submitted_at", null).select().single();
  if (r2.error) {
    await supabase.from("assessment_answers").delete().eq("attempt_id", attempt.id);
    throw r2.error;
  }
  return g;
}

// ---------- إدارة ----------
export async function archiveAssessment(id) {
  const { error } = await supabase.from("assessments").update({ archived: true }).eq("id", id);
  if (error) throw error;
}

// تحذير: بيمسح كل محاولاتك القديمة (الدليل) معاه. الأفضل archive
export async function deleteAssessment(id) {
  const { error } = await supabase.from("assessments").delete().eq("id", id);
  if (error) throw error;
}