import { supabase } from "./supabase.js";

export async function listProjects() {
  const { data, error } = await supabase.from("projects")
    .select("*, project_skills(skills(name_ar))").order("created_at", { ascending: false });
  if (error) throw error;
  return data;
}

export async function addProject(p, skillIds) {
  const { data, error } = await supabase.from("projects").insert(p).select().single();
  if (error) throw error;
  if (skillIds.length) {
    const r = await supabase.from("project_skills")
      .insert(skillIds.map((s) => ({ project_id: data.id, skill_id: s })));
    if (r.error) throw r.error;
  }
}

export async function patchProject(id, f) {
  const { error } = await supabase.from("projects").update(f).eq("id", id);
  if (error) throw error;
}

export async function deleteProject(id) {
  const { error } = await supabase.from("projects").delete().eq("id", id);
  if (error) throw error;
}

export async function listProjectTasks(pid) {
  const { data, error } = await supabase.from("project_tasks").select("*")
    .eq("project_id", pid).order("status").order("priority");
  if (error) throw error;
  return data;
}
export async function addProjectTask(pid, title, priority, due_date) {
  const { error } = await supabase.from("project_tasks")
    .insert({ project_id: pid, title, priority, due_date: due_date || null });
  if (error) throw error;
}
export async function setProjectTask(id, status) {
  const { error } = await supabase.from("project_tasks").update({ status }).eq("id", id);
  if (error) throw error;
}
export async function deleteProjectTask(id) {
  const { error } = await supabase.from("project_tasks").delete().eq("id", id);
  if (error) throw error;
}

export async function listEntries(pid) {
  const { data, error } = await supabase.from("project_entries").select("*")
    .eq("project_id", pid).order("created_at", { ascending: false });
  if (error) throw error;
  return data;
}
export async function addEntry(pid, entry_type, title, body) {
  const { error } = await supabase.from("project_entries")
    .insert({ project_id: pid, entry_type, title, body: body || null });
  if (error) throw error;
}
export async function setEntryResolved(id, resolved) {
  const { error } = await supabase.from("project_entries").update({ resolved }).eq("id", id);
  if (error) throw error;
}
export async function deleteEntry(id) {
  const { error } = await supabase.from("project_entries").delete().eq("id", id);
  if (error) throw error;
}