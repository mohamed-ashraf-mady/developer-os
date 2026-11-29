// حذف مؤجل مع تراجع، مشترك بين كل الصفحات
export const UNDO_MS = 5000;

// key: اسم التخزين في المتصفح، remove: دالة الحذف الحقيقي
export function pendingDeletes(key, remove) {
  function read() {
    try { return JSON.parse(localStorage.getItem(key)) || {}; }
    catch { return {}; }
  }
  const write = (p) => localStorage.setItem(key, JSON.stringify(p));

  const schedule = (id) => write({ ...read(), [id]: Date.now() + UNDO_MS });
  const undo = (id) => {
    const p = read();
    delete p[id];
    write(p);
  };
  // بيمسح اللي مهلته خلصت. لو المسح فشل، الحاجة بترجع تظهر ومعاها الخطأ
  async function flush() {
    for (const [id, at] of Object.entries(read())) {
      if (at > Date.now()) continue;
      try { await remove(id); }
      finally { undo(id); }
    }
  }
  const visible = (rows) => {
    const p = read();
    return rows.filter((r) => !(r.id in p));
  };
  return { schedule, undo, flush, visible };
}