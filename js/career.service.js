import { supabase } from "./supabase.js";
import { listSkillStatus } from "./skills.service.js";

function unwrap({ data, error }) {
  if (error) throw error;
  return data;
}

export async function getRoles() {
  const [roles, skills] = await Promise.all([
    supabase.from("target_roles").select("*, role_requirements(*)")
      .order("created_at").then(unwrap),
    listSkillStatus(),
  ]);
  for (const role of roles) {
    for (const r of role.role_requirements) {
      r.skill = skills.find((s) => s.id === r.skill_id) ?? null;
      // متطلب المهارة بيتحسب من التقييمات، والباقي من حالتك ودليلك
      r.met = r.skill
        ? Boolean(r.skill.latest) && r.skill.level >= r.required_level
        : r.status === "ready";
    }
  }
  return { roles, skills };
}

export async function addRole(title) {
  unwrap(await supabase.from("target_roles").insert({ title: title.trim() }));
}

export async function addRequirement(roleId, { skillId, level, title }) {
  const row = skillId
    ? { role_id: roleId, skill_id: skillId, required_level: level }
    : { role_id: roleId, title: title.trim() };
  if (!skillId && !row.title) throw new Error("اكتب المتطلب أو اختار مهارة");
  unwrap(await supabase.from("role_requirements").insert(row));
}

export async function listCareerItems() {
  return unwrap(await supabase.from("career_items").select("*")
    .order("area").order("created_at"));
}

export async function addCareerItem({ area, title, link }) {
  if (!title.trim()) throw new Error("اكتب العنوان");
  if (link && !/^https?:\/\//i.test(link)) throw new Error("الرابط لازم يبدأ بـ http أو https");
  unwrap(await supabase.from("career_items")
    .insert({ area, title: title.trim(), link: link || null }));
}

// table: role_requirements أو career_items
export async function savePreparation(table, id, status, evidence) {
  if (status === "ready" && evidence.trim().length < 10) {
    throw new Error("عشان تبقى جاهز اكتب دليل 10 حروف على الأقل");
  }
  unwrap(await supabase.from(table)
    .update({ status, evidence_note: evidence.trim() || null })
    .eq("id", id).select().single());
}

// table: target_roles أو role_requirements أو career_items
export async function removeRow(table, id) {
  unwrap(await supabase.from(table).delete().eq("id", id));
}