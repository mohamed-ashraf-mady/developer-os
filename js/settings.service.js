import { supabase } from "./supabase.js";

export const DEFAULT_INTERVALS = [1, 3, 7, 14, 30];

async function currentUserId() {
  const { data } = await supabase.auth.getSession();
  return data.session?.user.id ?? null;
}

export async function getSettings() {
  const id = await currentUserId();
  if (!id) return null;
  const { data, error } = await supabase.from("user_settings")
    .select("*").eq("user_id", id).maybeSingle();
  if (error) throw error;
  return data;
}

export async function updateSettings(changes) {
  const id = await currentUserId();
  if (!id) throw new Error("سجّل دخول الأول");
  const { error } = await supabase.from("user_settings")
    .update(changes).eq("user_id", id).select().single();
  if (error) throw error;
}

// بتحوّل "1, 3, 7" لأرقام وتتأكد إنها تصاعدية
export function parseIntervals(text) {
  const list = text.split(/[,،]/).map((t) => t.trim()).filter(Boolean).map(Number);
  const valid = list.length >= 1 && list.length <= 10 && list.every(
    (n, i) => Number.isInteger(n) && n >= 1 && n <= 3650 && (i === 0 || n > list[i - 1])
  );
  if (!valid) throw new Error("اكتب من 1 لـ 10 أرقام تصاعدية، مثلًا: 1, 3, 7");
  return list;
}