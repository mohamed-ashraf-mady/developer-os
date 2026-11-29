// شريط "اتمسحت • تراجع"
export function undoBar(message, ms, onUndo, onTimeout) {
  let stack = document.querySelector(".undo-stack");
  if (!stack) {
    stack = document.createElement("div");
    stack.className = "undo-stack";
    document.body.append(stack);
  }
  const bar = document.createElement("div");
  bar.className = "undo-bar";
  bar.setAttribute("role", "status");
  const text = document.createElement("span");
  text.textContent = message;
  const undo = document.createElement("button");
  undo.type = "button";
  undo.textContent = "تراجع";

  const timer = setTimeout(() => { bar.remove(); onTimeout(); }, ms + 100);
  undo.onclick = () => { clearTimeout(timer); bar.remove(); onUndo(); };

  bar.append(text, undo);
  stack.append(bar);
}