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
    #bar {pointer-events:auto;bottom:18px;left:50%;transform:translateX(-50%);width:max-content}
    .note {width:188px;pointer-events:auto;padding:2px 3px;background:#080f1c;border-radius:9px;box-shadow:0 4px 14px #0003}
    .note:not([hidden]) {gap:1px;flex-wrap:nowrap}
    .note:focus-within {z-index:2;border-color:#6ee7b7}
    .note textarea {order:-1;flex:1;min-width:0;outline:none;border:none;background:transparent;padding:3px 5px;font-size:12px;line-height:17px}
    .note textarea::placeholder {color:#93a6c2}
    .note button {flex:none;padding:2px;background:transparent;display:grid;place-items:center;width:21px;height:22px;color:#b6c7df}
    .note button:hover {background:#263953;color:white}
    .note button.pin {color:#6ee7b7}
    .note button.summary {order:-1;flex:1;min-width:0;display:block;padding:2px 5px;text-align:start;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:12px;color:white}
    .note [hidden] {display:none!important}
    #bar {padding:4px 7px;font-size:12px;bottom:10px;z-index:3}
    #bar:not([hidden]) {gap:5px;padding:6px 8px;align-items:center}
    #bar button {display:grid;place-items:center;width:31px;height:31px;padding:0;flex:none}
    #bar button[hidden] {display:none}
    #bar button:disabled {opacity:.4;cursor:default}
    #bar button.key {width:auto;padding:0 9px;font:600 12px system-ui;white-space:nowrap}
    #bar svg {width:17px;height:17px;stroke-linejoin:round}
    #bar strong {white-space:nowrap;margin:0 5px;font-variant-numeric:tabular-nums}
    #bar textarea {width:clamp(175px,25vw,330px);min-height:31px;max-height:92px;line-height:19px}
    #bar textarea::placeholder {color:#93a6c2}
    #bar .primary:hover {background:#96f8ce}
    #bar .clear:hover {background:#4b2330;color:#ffb3bc}
    @media(max-width:580px) {
      #bar:not([hidden]) {width:min(356px,calc(100vw - 16px))}
      #bar textarea {order:-1;width:100%}
      #bar strong {flex:1}
    }
    strong {color:#6ee7b7;margin-right:6px}
    textarea {width:100%;padding:5px 7px;font:13px/1.35 system-ui;color:inherit;background:#080f1c;border:1px solid #374b68;border-radius:8px;resize:none}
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
  function button(parent, label, fn) {
    const node = make("button", parent, label);
    node.onclick = fn;
    return node;
  }
  const bar = panel("bar");
  const cards = new Map();
  function icon(parent, label, path, action) {
    const node = button(parent, "", action);
    node.title = label;
    node.setAttribute("aria-label", label);
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", "15");
    svg.setAttribute("height", "15");
    const shape = document.createElementNS(svg.namespaceURI, "path");
    shape.setAttribute("d", path);
    shape.setAttribute("fill", "none");
    shape.setAttribute("stroke", "currentColor");
    shape.setAttribute("stroke-width", "1.8");
    shape.setAttribute("stroke-linecap", "round");
    svg.append(shape);
    node.append(svg);
    return node;
  }

  const count = make("strong", bar);
  let updateCount;
  root.addEventListener("input", () => updateCount?.());
  const undo = icon(bar, "Undo", "M9 5 3 11l6 6M3 11h11a7 7 0 0 1 7 7v1", null);
  const task = make("textarea", bar);
  task.rows = 1;
  task.dir = "auto";
  task.placeholder = "Task for all elements…";
  task.setAttribute("aria-label", "Group task");
  task.oninput = () => {
    task.style.height = "auto";
    task.style.height = task.scrollHeight + 2 + "px";
    layout();
  };
  const clear = button(bar, "Esc", null);
  clear.className = "key clear";
  clear.title = "Discard all notes (Esc)";
  clear.setAttribute("aria-label", clear.title);
  const copy = button(bar, "Ctrl + C", null);
  copy.className = "key primary";
  copy.title = "Copy all and close (Ctrl + C)";
  copy.setAttribute("aria-label", copy.title);
  const copySelection = icon(bar, copy.title, "M10 8h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2ZM15 5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2", () => copy.click());
  copySelection.className = "primary";
  const cancelSelection = icon(bar, "Clear selection (Esc)", "M6 6l12 12M18 6L6 18", () => clear.click());
  cancelSelection.className = "clear";
  bar.onkeydown = event => {
    event.stopPropagation();
    if (event.target === task && event.key === "Enter" && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      copy.click();
    }
  };

  function layout() {
    const occupied = [];
    const bottom = innerHeight - (bar.hidden ? 0 : bar.offsetHeight + 16);
    for (const [item, card] of cards) {
      const rect = item.element.getBoundingClientRect();
      const node = card.node;
      node.hidden = item.element.isConnected && (rect.bottom < 0 || rect.top > innerHeight);
      if (node.hidden) continue;
      const w = node.offsetWidth, h = node.offsetHeight;
      const x0 = rect.left + (item.anchor?.x ?? 0);
      const y0 = rect.top + (item.anchor?.y ?? 0);
      const candidates = item.anchor ? [
        [x0 + 12, y0 + 10], [x0 - w - 12, y0 + 10],
        [x0 + 12, y0 - h - 10], [x0 - w - 12, y0 - h - 10]
      ] : [
        [rect.right + 7, rect.top], [rect.left - w - 7, rect.top],
        [rect.left, rect.bottom + 7], [rect.left, rect.top - h - 7]
      ];
      for (const box of occupied) {
        candidates.push([box.left, box.bottom + 5], [box.left, box.top - h - 5]);
      }
      let best, score = Infinity;
      for (const [x, y] of candidates) {
        const left = Math.max(5, Math.min(x, innerWidth - w - 5));
        const top = Math.max(5, Math.min(y, bottom - h - 5));
        const right = left + w, end = top + h;
        const overlap = box => Math.max(0, Math.min(right, box.right) - Math.max(left, box.left)) *
          Math.max(0, Math.min(end, box.bottom) - Math.max(top, box.top));
        const cost = occupied.reduce((sum, box) => sum + overlap(box), 0) * 100 +
          (item.anchor ? (left <= x0 && x0 <= right && top <= y0 && y0 <= end ? 10000 : 0) : overlap(rect) * 5) +
          Math.abs(left - x0) + Math.abs(top - y0);
        if (cost < score) {
          score = cost;
          best = {left, top, right, bottom: end};
        }
      }
      node.style.left = best.left + "px";
      node.style.top = best.top + "px";
      occupied.push(best);
    }
  }

  function note(item, remove) {
    if (cards.has(item)) return cards.get(item).open();
    attach();
    const node = make("section", root);
    node.className = "note";
    const pin = icon(node, "Save for this page", "M4 3h12l5 5v13H3V3h1M8 3v6h8V3M7 21v-8h10v8", collapse);
    pin.className = "pin";
    icon(node, "Remove note", "M6 6l12 12M18 6L6 18", remove);
    const input = make("textarea", node);
    input.rows = 2;
    input.dir = "auto";
    input.placeholder = "Write a task…";
    input.setAttribute("aria-label", "Task");
    input.oninput = () => { item.task = input.value; };
    const summary = button(node, "", open);
    summary.className = "summary";
    summary.dir = "auto";
    function open() {
      input.hidden = pin.hidden = false;
      summary.hidden = true;
      layout();
      input.focus({preventScroll:true});
    }
    function collapse() {
      if (!input.value.trim()) return input.focus();
      summary.textContent = input.value.trim();
      summary.title = summary.textContent;
      summary.hidden = false;
      input.hidden = pin.hidden = true;
      layout();
    }
    node.onkeydown = event => {
      event.stopPropagation();
      if (event.target === input && !event.isComposing && event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        collapse();
      }
    };
    item.card = {node, open};
    cards.set(item, item.card);
    open();
  }
  return {
    owns: event => event.target === host,
    note, layout,
    visible(on) { host.style.setProperty("display", on ? "block" : "none", "important"); },
    groupTask: () => task.value.trim(),
    hasSelectedText() {
      const field = root.activeElement;
      return field instanceof HTMLTextAreaElement && field.selectionStart !== field.selectionEnd;
    },
    batch(items, actions) {
      for (const [item, card] of cards) {
        if (!items.includes(item)) {
          card.node.remove();
          cards.delete(item);
        }
      }
      bar.hidden = !items.length;
      if (bar.hidden) {
        updateCount = null;
        task.value = "";
        task.style.height = "";
        return;
      }
      attach();
      items.forEach(item => {
        if (!item.card) return;
        if (!cards.has(item)) {
          root.append(item.card.node);
          cards.set(item, item.card);
        }
      });
      const selection = cards.size < items.length;
      copy.hidden = clear.hidden = selection;
      copySelection.hidden = cancelSelection.hidden = !selection;
      const label = selection ? "selected" : "note";
      const amount = items.length + " " + label + (label === "note" && items.length !== 1 ? "s" : "");
      updateCount = () => {
        count.textContent = amount + " · " + actions.text().length.toLocaleString() + " chars";
      };
      updateCount();
      undo.onclick = actions.undo;
      undo.disabled = !actions.undo;
      copy.onclick = actions.copy;
      clear.onclick = actions.clear;
      layout();
    }
  };
}
