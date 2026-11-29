import { supabase } from "./supabase.js";

function unwrap({ data, error }) {
  if (error) throw error;
  return data;
}

export async function listResources() {
  return unwrap(await supabase.from("resources")
    .select("*, skills(name_ar), topics(name)")
    .order("created_at", { ascending: false }));
}

export async function listLinkOptions() {
  const [skills, topics] = await Promise.all([
    supabase.from("skills").select("id, name_ar").order("sort_order").then(unwrap),
    supabase.from("topics").select("id, name, modules(name)").order("name").then(unwrap),
  ]);
  return { skills, topics };
}

export async function addResource(resource) {
  if (!resource.title) throw new Error("اكتب العنوان");
  if (!/^https?:\/\//i.test(resource.url)) {
    throw new Error("الرابط لازم يبدأ بـ http أو https");
  }
  unwrap(await supabase.from("resources").insert(resource));
}

export async function updateResource(id, changes) {
  unwrap(await supabase.from("resources")
    .update(changes).eq("id", id).select().single());
}

export async function deleteResource(id) {
  unwrap(await supabase.from("resources").delete().eq("id", id));
}