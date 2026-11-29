import { supabase } from "./supabase.js";
import { pendingDeletes, UNDO_MS } from "./pending.js";

const pending = pendingDeletes("pendingNoteDeletes", deleteNote);
export const scheduleDelete = pending.schedule;
export const undoDelete = pending.undo;
export { UNDO_MS };

export const KINDS = {
  note: "ملاحظة", lesson: "درس", snippet: "كود", algorithm: "خوارزمية",
  definition: "تعريف", book: "ملاحظات كتاب", question: "سؤال", insight: "فكرة شخصية",
};

export async function listSkills() {
  const { data, error } = await supabase.from("skills").select("id, name_ar").order("sort_order");
  if (error) throw error;
  return data;
}

export async function listNotes({ q = "", kind = "", tag = "", fav = false, archived = false, topicId = null } = {}) {
  await pending.flush();
  let query = supabase.from("knowledge_notes").select("*")
    .eq("archived", archived).order("updated_at", { ascending: false });
  const clean = q.replace(/[,()%*\\]/g, " ").trim();
  if (clean) query = query.or(`title.ilike.%${clean}%,content.ilike.%${clean}%`);
  if (kind) query = query.eq("kind", kind);
  if (tag) query = query.contains("tags", [tag.replace(/^#/, "")]);
  if (fav) query = query.eq("favorite", true);
  if (topicId) query = query.eq("topic_id", topicId);
  const { data, error } = await query;
  if (error) throw error;
  return pending.visible(data);
}

export async function saveNote(n) {
  const { error } = await supabase.from("knowledge_notes").insert(n);
  if (error) throw error;
}

export async function patchNote(id, fields) {
  const { error } = await supabase.from("knowledge_notes").update(fields).eq("id", id);
  if (error) throw error;
}

export async function deleteNote(id) {
  const { error } = await supabase.from("knowledge_notes").delete().eq("id", id);
  if (error) throw error;
}

export async function getLinks(id) {
  const { data, error } = await supabase.from("note_links")
    .select("from_id, to_id").or(`from_id.eq.${id},to_id.eq.${id}`);
  if (error) throw error;
  const ids = [...new Set(data.map((l) => (l.from_id === id ? l.to_id : l.from_id)))];
  if (!ids.length) return [];
  const r = await supabase.from("knowledge_notes").select("id, title").in("id", ids);
  if (r.error) throw r.error;
  return pending.visible(r.data);
}

export async function addLink(from, to) {
  if (from === to) return;
  const { error } = await supabase.from("note_links")
    .upsert({ from_id: from, to_id: to }, { onConflict: "from_id,to_id" });
  if (error) throw error;
}

export async function removeLink(a, b) {
  const { error } = await supabase.from("note_links").delete()
    .or(`and(from_id.eq.${a},to_id.eq.${b}),and(from_id.eq.${b},to_id.eq.${a})`);
  if (error) throw error;
}