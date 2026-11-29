import { supabase } from "./supabase.js";
import { searchTopics } from "./roadmap.service.js";
import { listSkillStatus } from "./skills.service.js";

async function fetchLinks(table) {
  const rows = [];
  for (let start = 0; ; start += 1000) {
    const { data, error } = await supabase.from(table)
      .select("*").order("id").range(start, start + 999);
    if (error) throw error;
    rows.push(...data);
    if (data.length < 1000) return rows;
  }
}

export async function getLinkData() {
  const [topics, skills, topicPre, skillPre, topicSkills] = await Promise.all([
    searchTopics({}),
    listSkillStatus(),
    fetchLinks("topic_prerequisites"),
    fetchLinks("skill_prerequisites"),
    fetchLinks("topic_skills"),
  ]);
  return { topics, skills, topicPre, skillPre, topicSkills };
}

export async function addLink(table, row) {
  const { error } = await supabase.from(table).insert(row);
  if (error?.code === "23505") throw new Error("الربط ده موجود بالفعل");
  if (error) throw error;
}

export async function removeLink(table, id) {
  const { error } = await supabase.from(table).delete().eq("id", id).select().single();
  if (error) throw error;
}