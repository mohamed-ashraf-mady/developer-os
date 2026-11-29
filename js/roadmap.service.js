import { supabase } from "./supabase.js";

export async function listTracks() {
  const [t, u] = await Promise.all([
    supabase.from("tracks").select("*").order("sort_order"),
    supabase.from("user_tracks").select("track_id, state"),
  ]);
  if (t.error) throw t.error;
  if (u.error) throw u.error;
  const states = Object.fromEntries(u.data.map((x) => [x.track_id, x.state]));
  return t.data.map((tr) => ({ ...tr, state: states[tr.id] ?? "available" }));
}

export async function setTrackState(trackId, state) {
  const { error } = await supabase.from("user_tracks")
    .upsert({ track_id: trackId, state }, { onConflict: "user_id,track_id" });
  if (error) throw error;
}

export async function getModules(trackId) {
  const [m, p] = await Promise.all([
    supabase.from("modules").select("*").eq("track_id", trackId).order("sort_order"),
    supabase.from("user_module_progress").select("module_id, status"),
  ]);
  if (m.error) throw m.error;
  if (p.error) throw p.error;
  const st = Object.fromEntries(p.data.map((x) => [x.module_id, x.status]));
  return m.data.map((mod) => ({ ...mod, status: st[mod.id] ?? "not_started" }));
}

export async function setModuleStatus(moduleId, status) {
  const { error } = await supabase.from("user_module_progress")
    .upsert({ module_id: moduleId, status }, { onConflict: "user_id,module_id" });
  if (error) throw error;
}

export async function getTopics(moduleId) {
  const [t, p] = await Promise.all([
    supabase.from("topics").select("*").eq("module_id", moduleId).order("sort_order"),
    supabase.from("user_topic_progress").select("topic_id, status, confidence"),
  ]);
  if (t.error) throw t.error;
  if (p.error) throw p.error;
  const pr = Object.fromEntries(p.data.map((x) => [x.topic_id, x]));
  return t.data.map((tp) => ({
    ...tp,
    status: pr[tp.id]?.status ?? "not_started",
    confidence: pr[tp.id]?.confidence ?? null,
  }));
}

export async function setTopicProgress(topicId, status, confidence) {
  const { error } = await supabase.from("user_topic_progress")
    .upsert({ topic_id: topicId, status, confidence }, { onConflict: "user_id,topic_id" });
  if (error) throw error;
}

export async function searchTopics({ text = "", trackId = "", difficulty = "", status = "" }) {
  // Supabase بيرجّع 1000 صف بالكتير، فبنجيب على دفعات
  async function fetchAll(table, columns, key) {
    const rows = [];
    for (let start = 0; ; start += 1000) {
      const { data, error } = await supabase.from(table)
        .select(columns).order(key).range(start, start + 999);
      if (error) throw error;
      rows.push(...data);
      if (data.length < 1000) return rows;
    }
  }

  const [tracks, topics, progress] = await Promise.all([
    listTracks(),
    fetchAll("topics", "*, modules(name, track_id, sort_order)", "id"),
    fetchAll("user_topic_progress", "topic_id, status", "topic_id"),
  ]);
  const trackMap = new Map(tracks.map((t) => [t.id, t]));
  const statusMap = new Map(progress.map((p) => [p.topic_id, p.status]));
  const query = text.trim().toLowerCase();

  return topics
    .map((tp) => ({
      ...tp,
      track: trackMap.get(tp.modules.track_id),
      status: statusMap.get(tp.id) ?? "not_started",
    }))
    .filter((tp) =>
      (!query || `${tp.name} ${tp.description ?? ""} ${tp.modules.name}`.toLowerCase().includes(query)) &&
      (!trackId || tp.track.id === trackId) &&
      (!difficulty || tp.difficulty === Number(difficulty)) &&
      (!status || tp.status === status))
    .sort((a, b) =>
      a.track.sort_order - b.track.sort_order ||
      a.modules.sort_order - b.modules.sort_order ||
      a.sort_order - b.sort_order);
}

// رقم كبير ومتزايد، عشان المخصص يترتب بعد الأساسي
const nextOrder = () => Math.floor(Date.now() / 1000);

async function insertRow(table, row) {
  const { error } = await supabase.from(table)
    .insert({ ...row, sort_order: nextOrder() });
  if (error) throw error;
}

function required(name) {
  if (!name.trim()) throw new Error("اكتب الاسم");
  return name.trim();
}

export const addTrack = (name, description) => insertRow("tracks", {
  slug: `custom-${crypto.randomUUID()}`,
  name: required(name),
  description: description.trim() || null,
});

export const addModule = (trackId, name) =>
  insertRow("modules", { track_id: trackId, name: required(name) });

export const addTopic = (moduleId, { name, description, difficulty, hours }) =>
  insertRow("topics", {
    module_id: moduleId,
    name: required(name),
    description: description.trim() || null,
    difficulty,
    est_hours: hours,
  });

export async function listAllModules() {
  const { data, error } = await supabase.from("modules")
    .select("id, name, track_id").order("sort_order");
  if (error) throw error;
  return data;
}

export async function listCustom() {
  const tables = ["tracks", "modules", "topics"];
  const results = await Promise.all(tables.map((table) =>
    supabase.from(table).select("id, name").not("user_id", "is", null)));
  return results.flatMap(({ data, error }, i) => {
    if (error) throw error;
    return data.map((row) => ({ ...row, table: tables[i] }));
  });
}

export async function deleteCustom(table, id) {
  const { error } = await supabase.from(table).delete().eq("id", id).select().single();
  if (error) throw error;
}

// ---------- الاعتماديات والمهارات والدليل ----------
// بتجيب لمجموعة مواضيع: اللي قبلها، والمهارات المرتبطة، وهل فيه دليل إتقان
export async function getTopicLinks(topicIds) {
  if (!topicIds.length) return {};

  const [pre, sk, prog] = await Promise.all([
    supabase.from("topic_prerequisites")
      .select("item_id, prerequisite:topics!prerequisite_id(id, name)")
      .in("item_id", topicIds),
    supabase.from("topic_skills")
      .select("topic_id, skill:skills(id, name, name_ar)")
      .in("topic_id", topicIds),
    supabase.from("user_topic_progress").select("topic_id, status"),
  ]);
  for (const r of [pre, sk, prog]) if (r.error) throw r.error;

  const status = new Map(prog.data.map((p) => [p.topic_id, p.status]));

  // أدلة الإتقان على مستوى المهارة
  const skillIds = [...new Set(sk.data.map((r) => r.skill.id))];
  const evidence = await getSkillEvidence(skillIds);

  const out = {};
  for (const id of topicIds) out[id] = { prerequisites: [], skills: [], evidence: false };

  for (const r of pre.data) {
    const st = status.get(r.prerequisite.id) ?? "not_started";
    out[r.item_id].prerequisites.push({
      ...r.prerequisite,
      done: st === "completed" || st === "mastered",
    });
  }
  for (const r of sk.data) out[r.topic_id].skills.push(r.skill);

  // الموضوع فيه دليل لو أي مهارة مربوطة بيه عندها دليل كامل
  for (const id of topicIds) {
    out[id].evidence = out[id].skills.some((s) => evidence.has(s.id));
  }
  return out;
}

// المهارة ليها دليل لو: تقييم مستقل + (اختبار مستقل أو تمرين مستقل)
export async function getSkillEvidence(skillIds) {
    if (!skillIds.length) return new Set();

  const [a, as, ex] = await Promise.all([
    supabase.from("user_skill_assessments")
      .select("skill_id").eq("independent", true).in("skill_id", skillIds),
    supabase.from("assessments")
      .select("skill_id, assessment_attempts(help_used, submitted_at)")
      .in("skill_id", skillIds),
    supabase.from("exercises")
      .select("skill_id, exercise_attempts(success, help_used)")
      .in("skill_id", skillIds),
  ]);
  for (const r of [a, as, ex]) if (r.error) throw r.error;

  const assessed = new Set(a.data.map((r) => r.skill_id));
  const practiced = new Set();
  for (const r of as.data) {
    if (r.assessment_attempts.some((t) => t.submitted_at && t.help_used === "none")) practiced.add(r.skill_id);
  }
  for (const r of ex.data) {
    if (r.exercise_attempts.some((t) => t.success && t.help_used === "none")) practiced.add(r.skill_id);
  }
  return new Set([...assessed].filter((id) => practiced.has(id)));
}

// بتجيب مواضيع التراكات الـ active مع اعتمادياتها، عشان المدرّب يقترح اللي جاهز
export async function getReadyTopics(trackIds) {
  if (!trackIds.length) return { ready: [], blocked: [] };

  async function fetchAll(table, columns, key) {
    const rows = [];
    for (let start = 0; ; start += 1000) {
      const { data, error } = await supabase.from(table)
        .select(columns).order(key).range(start, start + 999);
      if (error) throw error;
      rows.push(...data);
      if (data.length < 1000) return rows;
    }
  }

  const [topics, prereqs, progress] = await Promise.all([
    fetchAll("topics", "id, name, sort_order, modules(name, sort_order, track_id)", "id"),
    fetchAll("topic_prerequisites", "item_id, prerequisite_id", "id"),
    fetchAll("user_topic_progress", "topic_id, status", "topic_id"),
  ]);

  const status = new Map(progress.map((p) => [p.topic_id, p.status]));
  const done = (id) => ["completed", "mastered"].includes(status.get(id) ?? "not_started");
  const byId = new Map(topics.map((t) => [t.id, t]));
  const need = new Map();
  for (const p of prereqs) {
    if (!need.has(p.item_id)) need.set(p.item_id, []);
    need.get(p.item_id).push(p.prerequisite_id);
  }

  const inActive = topics
    .filter((t) => trackIds.includes(t.modules.track_id))
    .sort((a, b) => a.modules.sort_order - b.modules.sort_order || a.sort_order - b.sort_order);

  const ready = [];
  const blocked = [];
  for (const t of inActive) {
    const st = status.get(t.id) ?? "not_started";
    const missing = (need.get(t.id) ?? []).filter((id) => !done(id)).map((id) => byId.get(id)?.name).filter(Boolean);
    if (st === "not_started" && !missing.length) ready.push(t);
    if (st === "in_progress" && missing.length) blocked.push({ ...t, missing });
  }
  return { ready, blocked };
}

// ---------- ملخصات المواضيع ----------
// بترجّع { base, mine } لكل موضوع: الأساسي (user_id = null) وملخصك أنت
export async function getSummaries(topicIds) {
  const out = {};
  for (const id of topicIds) out[id] = { base: null, mine: null };
  if (!topicIds.length) return out;
  const { data, error } = await supabase.from("topic_summaries")
    .select("id, topic_id, user_id, content").in("topic_id", topicIds);
  if (error) throw error;
  for (const r of data) out[r.topic_id][r.user_id ? "mine" : "base"] = r;
  return out;
}

export async function saveMySummary(topicId, content) {
  const clean = content.trim();
  if (!clean) {
    const { error } = await supabase.from("topic_summaries")
      .delete().eq("topic_id", topicId).not("user_id", "is", null);
    if (error) throw error;
    return;
  }
  const { data: u, error: ue } = await supabase.auth.getUser();
  if (ue) throw ue;
  const { error } = await supabase.from("topic_summaries")
    .upsert({ topic_id: topicId, user_id: u.user.id, content: clean }, { onConflict: "topic_id,user_id" });
  if (error) throw error;
}

// ---------- دروس المواضيع ----------
// بترجّع { topicId: [دروس] }
export async function getTopicLessons(topicIds) {
  if (!topicIds.length) return {};
  const { data, error } = await supabase.from("lessons")
    .select("id, topic_id, title_ar")
    .in("topic_id", topicIds).eq("archived", false).order("created_at");
  if (error) throw error;
  const out = {};
  for (const l of data) (out[l.topic_id] ??= []).push(l);
  return out;
}