// نافذة تأكيد/تنبيه بشكل الموقع بدل confirm() و alert() بتوع المتصفح
// ملحوظة: نص زرار التأكيد مايبدأش بـ "حذف" أو "مسح" عشان details.js مايطلبش ضغطتين

function open(message, { ok = "تأكيد", cancel = "إلغاء", danger = false } = {}) {
  return new Promise((resolve) => {
    const d = document.createElement("dialog");
    d.className = "ask";

    const form = document.createElement("form");
    form.method = "dialog";

    const p = document.createElement("p");
    p.textContent = message;

    const actions = document.createElement("div");
    actions.className = "row";

    const okBtn = document.createElement("button");
    okBtn.value = "ok";
    okBtn.textContent = ok;
    if (danger) okBtn.className = "remove";
    actions.append(okBtn);

    if (cancel) {
      const c = document.createElement("button");
      c.value = "cancel";
      c.className = "ghost";
      c.textContent = cancel;
      actions.append(c);
    }

    form.append(p, actions);
    d.append(form);
    document.body.append(d);

    // الضغط برّه النافذة = إلغاء، و Esc = إلغاء
    d.addEventListener("click", (e) => { if (e.target === d) d.close("cancel"); });
    d.addEventListener("close", () => {
      resolve(d.returnValue === "ok");
      d.remove();
    });

    d.showModal();
    (cancel ? actions.lastChild : okBtn).focus();
  });
}

// تأكيد: const yes = await ask("تمسح؟", { danger: true });
export const ask = (message, opts) => open(message, opts);

// تنبيه بزرار واحد
export const notify = (message) => open(message, { ok: "تمام", cancel: null });

// أي alert() قديم في الموقع هيظهر بالشكل الجديد تلقائي
window.alert = (m) => { notify(String(m)); };