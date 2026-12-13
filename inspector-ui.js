function createInspectorUI() {
  const host = document.createElement("vamber-ai-tools");
  host.style.cssText = "all:initial!important;position:fixed!important;inset:0!important;pointer-events:none!important;z-index:2147483647!important";
  const root = host.attachShadow({ mode: "closed" });
  const style = document.createElement("style");
  style.textContent = `
    * {box-sizing:border-box}
    section {position:fixed;background:#0c1526;color:#eef6ff;border:1px solid #30425a;border-radius:13px;
      box-shadow:0 10px 32px #0005;font:500 13px/1.45 system-ui,sans-serif;padding:12px;max-width:calc(100vw - 16px)}
    section:not([hidden]) {display:flex;gap:8px;align-items:center;flex-wrap:wrap}
    #bar, #editor {pointer-events:auto;bottom:18px;left:50%;transform:translateX(-50%);width:max-content}
    #editor {width:360px;padding:16px;justify-content:flex-end;max-height:95vh;overflow:auto}
    #tip {white-space:pre-line;overflow-wrap:anywhere;max-width:min(350px,95vw);padding:7px 11px;font-size:12px;color:#c7f9df}
    strong {color:#6ee7b7;margin-right:6px}
    #editor strong {width:100%;overflow-wrap:anywhere}
    textarea {width:100%;padding:10px;font:14px/1.5 system-ui;color:inherit;background:#080f1c;border:1px solid #374b68;border-radius:8px;resize:vertical}
    button {font:inherit;background:#1e3047;color:inherit;padding:7px 11px;border:0;border-radius:7px;cursor:pointer}
    button:hover {background:#304964}
    button.primary {background:#6ee7b7;color:#08231a;font-weight:700}
    :focus-visible {outline:2px solid #67e8f9;outline-offset:2px}
  `;
  root.append(style);
  function make(tag, parent, text = "") {
    const node = document.createElement(tag);
    node.textContent = text;
    parent.append(node);
    return node;
  }
  function panel(id) {
    const node = make("section", root);
    node.id = id;
    node.hidden = true;
    return node;
  }
  function attach() {
    if (!host.isConnected) document.documentElement.append(host);
  }
  function button(parent, label, fn, primary = false) {
    const node = make("button", parent, label);
    node.onclick = fn;
    if (primary) node.className = "primary";
  }
  const tip = panel("tip");
  const bar = panel("bar");
  const editor = panel("editor");
  let previousFocus;
  function close() {
    if (editor.hidden) return;
    editor.hidden = true;
    editor.replaceChildren();
    previousFocus?.focus({ preventScroll: true });
    previousFocus = null;
  }
  return {
    owns: event => event.target === host,
    editing: () => !editor.hidden,
    close,
    hideTip() { tip.hidden = true; },
    preview(element, subtitle) {
      attach();
      const rect = element.getBoundingClientRect();
      tip.textContent = element.localName + "   ·   " + Math.round(rect.width) + " × " + Math.round(rect.height) +
        (subtitle ? "\n" + subtitle : "");
      tip.hidden = false;
      tip.style.left = Math.max(6, Math.min(rect.left, innerWidth - tip.offsetWidth - 8)) + "px";
      const above = rect.top - tip.offsetHeight - 7;
      tip.style.top = Math.max(4, above >= 4 ? above : Math.min(rect.bottom + 7, innerHeight - tip.offsetHeight - 6)) + "px";
    },
    batch(count, length, undo, edit, copy, clear) {
      bar.replaceChildren();
      bar.hidden = !count;
      if (!count) return;
      attach();
      make("strong", bar, count + " selected · " + length.toLocaleString() + " chars");
      button(bar, "Undo", undo);
      button(bar, "Edit task", edit);
      button(bar, "Copy", copy, true);
      button(bar, "Clear", clear);
    },
    edit(title, task, submit) {
      attach();
      close();
      previousFocus = document.activeElement;
      editor.hidden = false;
      make("strong", editor, title);
      const input = make("textarea", editor);
      input.rows = 3;
      input.dir = "auto";
      input.value = task;
      input.placeholder = "What would you like to change?";
      input.setAttribute("aria-label", "Task");
      const save = async () => {
        if (input.value.trim() && await submit(input.value.trim()) && input.isConnected) close();
      };
      input.onkeydown = event => {
        if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
          event.preventDefault();
          save();
        }
      };
      editor.onkeydown = event => {
        event.stopPropagation();
        if (event.key === "Escape") close();
      };
      button(editor, "Cancel", close);
      button(editor, "Copy ↵", save, true);
      input.focus();
    }
  };
}
