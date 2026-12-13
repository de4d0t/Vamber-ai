function createInspectorUI(cancelGroup) {
  const host = document.createElement("vamber-ai-tools");
  host.style.cssText = "all:initial!important;position:fixed!important;inset:0!important;pointer-events:none!important;z-index:2147483647!important";
  const root = host.attachShadow({ mode: "closed" });
  const style = document.createElement("style");
  style.textContent = `
    * {box-sizing:border-box}
    section {position:fixed;background:#0c1526;color:#eef6ff;border:1px solid #30425a;border-radius:13px;
      box-shadow:0 10px 32px #0005;font:500 13px/1.45 system-ui,sans-serif;padding:12px;max-width:calc(100vw - 16px)}
    section:not([hidden]) {display:flex;gap:8px;align-items:center;flex-wrap:wrap}
    #bar {pointer-events:auto;bottom:10px;left:50%;transform:translateX(-50%);width:280px;z-index:3}
    .editor {width:188px;pointer-events:auto;padding:2px 3px;background:#080f1c;border-radius:9px;box-shadow:0 4px 14px #0003}
    .editor:not([hidden]) {gap:1px;flex-wrap:nowrap}
    .editor:focus-within {z-index:2;border-color:#6ee7b7}
    .editor textarea {order:-1;flex:1;min-width:0;outline:none;border:none;background:transparent;padding:3px 5px;font-size:12px;line-height:17px}
    .editor textarea::placeholder {color:#93a6c2}
    .editor button {flex:none;padding:2px;background:transparent;display:grid;place-items:center;width:21px;height:22px;color:#b6c7df}
    .editor button:hover {background:#263953;color:white}
    .editor button.pin {color:#6ee7b7}
    .editor button.summary {order:-1;flex:1;min-width:0;display:block;padding:2px 5px;text-align:start;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:12px;color:white}
    .editor [hidden] {display:none!important}
    .editor {border-top-left-radius:0;border-top-right-radius:0}
    .editor:has(.pin[hidden]) {border-top-left-radius:9px}
    .editor .handle {position:absolute;left:-1px;right:-1px;bottom:100%;display:flex;pointer-events:none}
    .editor .handle button {pointer-events:auto;width:30px;height:25px;background:#142237;
      border:1px solid #30425a;border-bottom:0;border-radius:10px 10px 0 0;box-shadow:0 -3px 8px #0002}
    .editor:focus-within .handle button {border-color:#6ee7b7}
    .editor .handle .pin:hover {background:#1c4039}
    .editor .handle button:last-child {margin-left:auto}
    .editor .handle button:last-child:hover {color:#fda4af;background:#442030}
    #bar textarea {line-height:19px;padding:4px 6px;font-size:13px}
    textarea {width:100%;padding:5px 7px;font:13px/1.35 system-ui;color:inherit;background:#080f1c;border:1px solid #374b68;border-radius:8px;resize:none}
    button {font:inherit;background:#1e3047;color:inherit;padding:7px 11px;border:0;border-radius:7px;cursor:pointer}
    button:hover {background:#304964}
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

  const group = createEditor(bar, cancelGroup, true);
  const task = group.input;

  function layout() {
    const occupied = [];
    const bottom = innerHeight - (bar.hidden ? 0 : bar.offsetHeight + group.controls.offsetHeight + 16);
    for (const [item, card] of cards) {
      const rect = item.element.getBoundingClientRect();
      const node = card.node;
      node.hidden = item.element.isConnected && (rect.bottom < 0 || rect.top > innerHeight);
      if (node.hidden) continue;
      const tabHeight = card.controls.offsetHeight;
      const w = node.offsetWidth, h = node.offsetHeight + tabHeight;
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
      node.style.top = (best.top + tabHeight) + "px";
      occupied.push(best);
    }
  }

  function createEditor(node, remove, shared = false) {
    node.classList.add("editor");
    const controls = make("div", node);
    controls.className = "handle";
    const pin = icon(controls, "Save for this page", "M4 3h12l5 5v13H3V3h1M8 3v6h8V3M7 21v-8h10v8", collapse);
    pin.className = "pin";
    icon(controls, shared ? "Cancel selection" : "Remove note", "M6 6l12 12M18 6L6 18", remove);
    const input = make("textarea", node);
    input.rows = 2;
    input.dir = "auto";
    input.placeholder = shared ? "Task for all elements…" : "Write a task…";
    input.setAttribute("aria-label", shared ? "Group task" : "Task");
    const summary = button(node, "", open);
    summary.className = "summary";
    summary.dir = "auto";
    summary.hidden = true;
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
      if (!shared && event.target === input && !event.isComposing && event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        collapse();
      }
    };
    function reset() {
      input.value = summary.textContent = summary.title = "";
      input.hidden = pin.hidden = false;
      summary.hidden = true;
    }
    return { input, open, reset, controls };
  }

  function note(item, remove) {
    if (cards.has(item)) return cards.get(item).open();
    attach();
    const node = make("section", root);
    node.className = "note";
    const {input, open, controls} = createEditor(node, remove);
    input.oninput = () => { item.task = input.value; };
    item.card = {node, open, controls};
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
    batch(items) {
      for (const [item, card] of cards) {
        if (!items.includes(item)) {
          card.node.remove();
          cards.delete(item);
        }
      }
      bar.hidden = !items.some(item => item.multi);
      if (bar.hidden) group.reset();
      else attach();
      items.forEach(item => {
        if (!item.card) return;
        if (!cards.has(item)) {
          root.append(item.card.node);
          cards.set(item, item.card);
        }
      });
      layout();
    }
  };
}
