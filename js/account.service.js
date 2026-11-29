import { supabase } from "./supabase.js";

// اسم الجدول، والأعمدة اللي بنرتب بيها
const USER_TABLES = {
  profiles: ["id"],
  user_settings: ["user_id"],
  user_tracks: ["user_id", "track_id"],
  user_module_progress: ["user_id", "module_id"],
  user_topic_progress: ["user_id", "topic_id"],
  tasks: ["id"],
  study_sessions: ["id"],
  error_journal: ["id"],
  review_schedule: ["id"],
  user_skill_assessments: ["id"],
  knowledge_notes: ["id"],
  note_links: ["user_id", "from_id", "to_id"],
  exercises: ["id"],
  exercise_attempts: ["id"],
  projects: ["id"],
  project_skills: ["user_id", "project_id", "skill_id"],
  project_tasks: ["id"],
  project_entries: ["id"],
  weekly_reviews: ["id"],
  milestones: ["id"],
  activity_log: ["id"],
  target_roles: ["id"],
  role_requirements: ["id"],
  career_items: ["id"],
  interview_questions: ["id"],
  interview_attempts: ["id"],
  assessments: ["id"],
  assessment_questions: ["id"],
  assessment_options: ["id"],
  assessment_attempts: ["id"],
  assessment_answers: ["id"],
  lessons: ["id"],
  lesson_sections: ["id"],
  lesson_progress: ["user_id", "lesson_id"],
  lesson_section_progress: ["user_id", "section_id"],
  lesson_prerequisites: ["id"],
  resources: ["id"],
  topic_prerequisites: ["id"],
  skill_prerequisites: ["id"],
  topic_skills: ["id"],
  review_log: ["id"],
  topic_summaries: ["id"],
};

// جداول المنهج، عشان الـ IDs اللي في بياناتك يبقى ليها معنى
const REFERENCE_TABLES = {
  tracks: ["id"], modules: ["id"], topics: ["id"], skills: ["id"],
};

async function getUser() {
  const { data } = await supabase.auth.getSession();
  if (!data.session) throw new Error("سجّل دخول الأول");
  return data.session.user;
}

async function fetchTable(table, keys) {
  const size = 1000;
  const rows = [];
  for (let start = 0; ; start += size) {
    let query = supabase.from(table).select("*");
    for (const key of keys) query = query.order(key);
    const { data, error } = await query.range(start, start + size - 1);
    if (error) throw new Error(`${table}: ${error.message}`);
    rows.push(...data);
    if (data.length < size) return rows;
  }
}

export async function exportAllData() {
  const user = await getUser();
  const result = {
    exported_at: new Date().toISOString(),
    account: { email: user.email },
    data: {},
    reference: {},
  };
  for (const [table, keys] of Object.entries(USER_TABLES)) {
    result.data[table] = await fetchTable(table, keys);
  }
  for (const [table, keys] of Object.entries(REFERENCE_TABLES)) {
    result.reference[table] = await fetchTable(table, keys);
  }
  return result;
}

export async function getDisplayName() {
  const user = await getUser();
  const { data, error } = await supabase.from("profiles")
    .select("display_name").eq("id", user.id).maybeSingle();
  if (error) throw error;
  return data?.display_name ?? "";
}

export async function saveDisplayName(name) {
  const user = await getUser();
  const { error } = await supabase.from("profiles")
    .update({ display_name: name.trim() || null })
    .eq("id", user.id).select().single();
  if (error) throw error;
}

export async function changePassword(currentPassword, newPassword) {
  if (newPassword.length < 8) throw new Error("الباسورد الجديد 8 حروف على الأقل");
  const user = await getUser();
  // بنتأكد من الباسورد الحالي الأول
  const check = await supabase.auth.signInWithPassword({
    email: user.email, password: currentPassword,
  });
  if (check.error) throw new Error(`فشل التأكد من الباسورد الحالي: ${check.error.message}`);
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw error;
}

export async function signOutOtherDevices() {
  const { error } = await supabase.auth.signOut({ scope: "others" });
  if (error) throw error;
}