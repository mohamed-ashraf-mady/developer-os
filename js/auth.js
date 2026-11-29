import { supabase } from "./supabase.js";

export const signUp = (email, password) =>
  supabase.auth.signUp({ email, password });

export const signIn = (email, password) =>
  supabase.auth.signInWithPassword({ email, password });

export const signOut = () => supabase.auth.signOut();

// بتحمي الصفحات: لو مفيش مستخدم مسجل، ترجعه لصفحة الدخول
export async function requireUser() {
  const { data } = await supabase.auth.getSession();
  if (!data.session) {
    location.href = "login.html";
    return null;
  }
  return data.session.user;
}