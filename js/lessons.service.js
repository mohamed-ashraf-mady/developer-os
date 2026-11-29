import { supabase } from "./supabase.js";

// ترتيب الأقسام الـ 8 ثابت
export const SECTIONS = [
  ["intro", "مقدمة"], ["explanation", "شرح"], ["examples", "أمثلة"], ["practice", "تطبيق"],
  ["exercises", "تمارين"], ["check", "اختبار"], ["summary", "ملخص"], ["review", "مراجعة"],
];
export const SECTION_LABELS = Object.fromEntries(SECTIONS);
const SECTION_KEYS = SECTIONS.map(([k]) => k);

// ---------- قراءة وفحص الـ JSON ----------
// بيقبل درس واحد، أو { "lessons": [...] }، أو array من الدروس
export function parseLessonsJson(text) {
  let data;
  const clean = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  try { data = JSON.parse(clean); }
  catch (e) { throw new Error("الـ JSON مش صحيح: " + e.message); }

  const list = Array.isArray(data) ? data : Array.isArray(data?.lessons) ? data.lessons : [data];
  if (!list.length || list.some((x) => !x || typeof x !== "object" || Array.isArray(x))) {
    throw new Error("لازم درس واحد (object) أو lessons فيها دروس");
  }

  const seen = new Set();
  return list.map((l, i) => {
    const n = list.length > 1 ? `درس ${i + 1}: ` : "";
    const title_ar = String(l.title_ar ?? "").trim();
    const title_en = String(l.title_en ?? "").trim();
    if (!title_ar) throw new Error(`${n}العنوان العربي (title_ar) مطلوب`);
    if (!title_en) throw new Error(`${n}العنوان الإنجليزي (title_en) مطلوب`);
    const key = title_en.toLowerCase();
    if (seen.has(key)) throw new Error(`${n}العنوان الإنجليزي "${title_en}" متكرر في نفس اللصقة`);
    seen.add(key);

    const difficulty = Number(l.difficulty ?? 2);
    if (![1, 2, 3].includes(difficulty)) throw new Error(`${n}difficulty لازم 1 أو 2 أو 3`);
    const est = l.est_minutes == null ? null : Number(l.est_minutes);
    if (est !== null && !(Number.isInteger(est) && est >= 1 && est <= 1440)) {
      throw new Error(`${n}est_minutes لازم رقم صحيح من 1 لـ 1440`);
    }

    if (!l.sections || typeof l.sections !== "object" || Array.isArray(l.sections)) {
      throw new Error(`${n}sections لازم object فيه الأقسام الـ 8`);
    }
    const sections = SECTION_KEYS.map((k, idx) => {
      const content = String(l.sections[k] ?? "").trim();
      if (!content) throw new Error(`${n}القسم "${k}" ناقص أو فاضي`);
      return { section_type: k, content, sort_order: idx + 1 };
    });

    const prerequisites = l.prerequisites == null ? [] : l.prerequisites;
    if (!Array.isArray(prerequisites) || prerequisites.some((p) => typeof p !== "string" || !p.trim())) {
      throw new Error(`${n}prerequisites لازم قايمة بالعناوين الإنجليزي لدروس تانية`);
    }

    return {
      title_ar, title_en,
      description: String(l.description ?? "").trim() || null,
      objectives: String(l.objectives ?? "").trim() || null,
      skill_slug: l.skill_slug ? String(l.skill_slug).trim() : null,
      topic_name: l.topic_name ? String(l.topic_name).trim() : null,
      difficulty, est_minutes: est, sections,
      prerequisites: prerequisites.map((p) => p.trim()),
    };
  });
}

// ---------- حفظ ----------
// skillId (اختياري) بيغلب skill_slug اللي في الـ JSON
export async function importLessons(parsedList, skillId = null) {
  // 1) دروس موجودة عندك (للتكرار وللاعتماديات)
  const ex = await supabase.from("lessons").select("id, title_en");
  if (ex.error) throw ex.error;
  const byTitle = new Map(ex.data.map((r) => [r.title_en.toLowerCase(), r.id]));
  for (const p of parsedList) {
    if (byTitle.has(p.title_en.toLowerCase())) {
      throw new Error(`الدرس "${p.title_en}" موجود قبل كده`);
    }
  }

  // 2) المهارات
  const slugs = [...new Set(parsedList.map((p) => p.skill_slug).filter(Boolean))];
  const skillBySlug = new Map();
  if (slugs.length) {
    const r = await supabase.from("skills").select("id, slug").in("slug", slugs);
    if (r.error) throw r.error;
    r.data.forEach((s) => skillBySlug.set(s.slug, s.id));
    const missing = slugs.filter((s) => !skillBySlug.has(s));
    if (missing.length) throw new Error(`المهارة "${missing[0]}" مش موجودة`);
  }

  // 3) المواضيع (لازم اسم واحد بالظبط)
  const topicByName = new Map();
  for (const name of new Set(parsedList.map((p) => p.topic_name).filter(Boolean))) {
    const r = await supabase.from("topics").select("id").eq("name", name);
    if (r.error) throw r.error;
    if (r.data.length === 0) throw new Error(`الموضوع "${name}" مش موجود`);
    if (r.data.length > 1) throw new Error(`اسم الموضوع "${name}" متكرر في أكتر من تراك، سيبه فاضي وإنت اربطه بعدين`);
    topicByName.set(name, r.data[0].id);
  }

  // 4) نجهّز الصفوف. الـ IDs بنولّدها هنا عشان اعتماديات نفس اللصقة
  const ids = parsedList.map(() => crypto.randomUUID());
  parsedList.forEach((p, i) => byTitle.set(p.title_en.toLowerCase(), ids[i]));

  const lessons = [], sections = [], prereqs = [];
  parsedList.forEach((p, i) => {
    lessons.push({
      id: ids[i], title_ar: p.title_ar, title_en: p.title_en, description: p.description,
      objectives: p.objectives, difficulty: p.difficulty, est_minutes: p.est_minutes,
      skill_id: skillId || (p.skill_slug ? skillBySlug.get(p.skill_slug) : null) || null,
      topic_id: p.topic_name ? topicByName.get(p.topic_name) : null,
    });
    p.sections.forEach((s) => sections.push({ lesson_id: ids[i], ...s }));
    for (const title of p.prerequisites) {
      const pid = byTitle.get(title.toLowerCase());
      if (!pid) throw new Error(`الدرس "${p.title_en}": الاعتمادية "${title}" مش موجودة`);
      prereqs.push({ item_id: ids[i], prerequisite_id: pid });
    }
  });

  // 5) الحفظ. مفيش transaction من الفرونت، فلو فشل بنمسح اللي اتضاف
  const r1 = await supabase.from("lessons").insert(lessons);
  if (r1.error) throw r1.error;
  try {
    const r2 = await supabase.from("lesson_sections").insert(sections);
    if (r2.error) throw r2.error;
    if (prereqs.length) {
      const r3 = await supabase.from("lesson_prerequisites").insert(prereqs);
      if (r3.error) throw r3.error;
    }
  } catch (err) {
    await supabase.from("lessons").delete().in("id", ids);
    throw err;
  }
  return lessons.length;
}

// ---------- قراءة ----------
export async function listLessons() {
  const [l, p, sp] = await Promise.all([
    supabase.from("lessons")
      .select("*, skill:skills(name, name_ar), topic:topics(name), lesson_sections(id)")
      .eq("archived", false)
      .order("created_at", { ascending: false }),
    supabase.from("lesson_progress").select("*"),
    supabase.from("lesson_section_progress").select("section_id"),
  ]);
  if (l.error) throw l.error;
  if (p.error) throw p.error;
  if (sp.error) throw sp.error;
  const done = new Set(sp.data.map((r) => r.section_id));
  return l.data.map((x) => {
    const sectionIds = (x.lesson_sections ?? []).map((s) => s.id);
    const progress = p.data.find((r) => r.lesson_id === x.id) ?? null;
    return {
      ...x,
      sectionsTotal: sectionIds.length,
      sectionsDone: sectionIds.filter((id) => done.has(id)).length,
      progress,
      completed: !!progress?.completed_at,
    };
  });
}

export async function getLesson(id) {
  const { data, error } = await supabase.from("lessons")
    .select("*, skill:skills(name, name_ar), topic:topics(name), lesson_sections(*)")
    .eq("id", id).single();
  if (error) throw error;
  const { lesson_sections, ...head } = data;
  const sections = [...(lesson_sections ?? [])].sort((a, b) => a.sort_order - b.sort_order);
  const sectionIds = sections.map((s) => s.id);

  const [p, sp, pre, ex, as] = await Promise.all([
    supabase.from("lesson_progress").select("*").eq("lesson_id", id).maybeSingle(),
    sectionIds.length
      ? supabase.from("lesson_section_progress").select("section_id").in("section_id", sectionIds)
      : Promise.resolve({ data: [], error: null }),
    supabase.from("lesson_prerequisites")
      .select("prerequisite:lessons!prerequisite_id(id, title_ar, title_en)")
      .eq("item_id", id),
    supabase.from("exercises").select("id, title").eq("lesson_id", id),
    supabase.from("assessments").select("id, title").eq("lesson_id", id).eq("archived", false),
  ]);
  for (const r of [p, sp, pre, ex, as]) if (r.error) throw r.error;

  // الاعتماديات اللي خلّصتها
  const preIds = pre.data.map((r) => r.prerequisite.id);
  let completedPre = new Set();
  if (preIds.length) {
    const c = await supabase.from("lesson_progress").select("lesson_id")
      .in("lesson_id", preIds).not("completed_at", "is", null);
    if (c.error) throw c.error;
    completedPre = new Set(c.data.map((r) => r.lesson_id));
  }

  return {
    ...head,
    sections,
    doneSectionIds: sp.data.map((r) => r.section_id),
    progress: p.data ?? null,
    prerequisites: pre.data.map((r) => ({ ...r.prerequisite, completed: completedPre.has(r.prerequisite.id) })),
    exercises: ex.data,
    assessments: as.data,
  };
}

// ---------- تقدّم ----------
// "خلّصت الدرس" = علّمت الـ 8 أقسام. ده مش إتقان، الإتقان بيجي من الأدلة
export async function setSectionDone(lesson, sectionId, done) {
  const now = new Date().toISOString();
  if (done) {
    const r = await supabase.from("lesson_section_progress")
      .upsert({ section_id: sectionId }, { onConflict: "user_id,section_id", ignoreDuplicates: true });
    if (r.error) throw r.error;
  } else {
    const r = await supabase.from("lesson_section_progress").delete().eq("section_id", sectionId);
    if (r.error) throw r.error;
  }

  const doneSet = new Set(lesson.doneSectionIds);
  if (done) doneSet.add(sectionId); else doneSet.delete(sectionId);
  const allDone = lesson.sections.every((s) => doneSet.has(s.id));

  const r2 = await supabase.from("lesson_progress").upsert({
    lesson_id: lesson.id,
    last_activity_at: now,
    completed_at: allDone ? (lesson.progress?.completed_at ?? now) : null,
  }, { onConflict: "user_id,lesson_id" });
  if (r2.error) throw r2.error;
  return { allDone };
}

export async function setConfidence(lessonId, value) {
  const v = value === null || value === "" ? null : Number(value);
  if (v !== null && !(Number.isInteger(v) && v >= 1 && v <= 5)) throw new Error("الثقة من 1 لـ 5");
  const { error } = await supabase.from("lesson_progress").upsert({
    lesson_id: lessonId, confidence: v, last_activity_at: new Date().toISOString(),
  }, { onConflict: "user_id,lesson_id" });
  if (error) throw error;
}

// ---------- ربط الأنشطة ----------
// kind: "exercise" أو "assessment". lessonId = null بيفك الربط
export async function linkActivity(kind, id, lessonId) {
  const table = { exercise: "exercises", assessment: "assessments" }[kind];
  if (!table) throw new Error("نوع النشاط مش معروف");
  const { error } = await supabase.from(table).update({ lesson_id: lessonId }).eq("id", id);
  if (error) throw error;
}

// ---------- إدارة ----------
export async function archiveLesson(id) {
  const { error } = await supabase.from("lessons").update({ archived: true }).eq("id", id);
  if (error) throw error;
}

export async function deleteLesson(id) {
  const run = async (q) => { const r = await q; if (r.error) throw r.error; };
  const sec = await supabase.from("lesson_sections").select("id").eq("lesson_id", id);
  if (sec.error) throw sec.error;
  const secIds = sec.data.map((s) => s.id);

  // فك ربط التمارين والاختبارات (مش بتتمسح)
  await run(supabase.from("exercises").update({ lesson_id: null }).eq("lesson_id", id));
  await run(supabase.from("assessments").update({ lesson_id: null }).eq("lesson_id", id));
  // مسح كل حاجة تابعة للدرس
  await run(supabase.from("lesson_prerequisites").delete().or(`item_id.eq.${id},prerequisite_id.eq.${id}`));
  if (secIds.length) await run(supabase.from("lesson_section_progress").delete().in("section_id", secIds));
  await run(supabase.from("lesson_progress").delete().eq("lesson_id", id));
  await run(supabase.from("lesson_sections").delete().eq("lesson_id", id));
  await run(supabase.from("lessons").delete().eq("id", id));
}