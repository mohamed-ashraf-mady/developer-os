import { supabase } from "./supabase.js";

function unwrap({ data, error }) {
  if (error) throw error;
  return data;
}

export async function listQuestions() {
  const rows = unwrap(await supabase.from("interview_questions")
    .select("*, interview_attempts(*)").order("created_at"));
  return rows.map((q) => {
    const attempts = q.interview_attempts
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
    const latest = attempts[0] ?? null;
    // ضعيف = آخر محاولة ثقتها 2 أو أقل
    return { ...q, attempts, latest, weak: latest !== null && latest.confidence <= 2 };
  });
}

export async function addQuestion(category, question) {
  if (!question.trim()) throw new Error("اكتب السؤال");
  unwrap(await supabase.from("interview_questions")
    .insert({ category, question: question.trim() }));
}

export async function addAttempt(questionId, answer, confidence) {
  if (!answer.trim()) throw new Error("اكتب إجابتك الأول");
  unwrap(await supabase.from("interview_attempts")
    .insert({ question_id: questionId, answer: answer.trim(), confidence }));
}

export async function deleteQuestion(id) {
  unwrap(await supabase.from("interview_questions").delete().eq("id", id));
}