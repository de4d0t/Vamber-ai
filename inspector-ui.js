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
    .note {width:214px;pointer-events:auto;padding:6px 8px;border-radius:9px;box-shadow:0 4px 14px #0003}
    .note:not([hidden]) {gap:3px}
    .note:focus-within {z-index:2;border-color:#6ee7b7}
    .note strong {font:600 11px system-ui;flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .note button {padding:2px;background:transparent;display:grid;place-items:center;width:22px;height:22px;color:#b6c7df}
    .note button:hover {background:#263953;color:white}
    .note button.pin {color:#6ee7b7}
    .note.saved strong {flex:0 0 auto;max-width:60px}
    .note.saved button.summary {order:1;flex:1;min-width:0}
    .note.saved button[aria-label="Remove note"] {order:2}
    .note button.summary {display:block;height:auto;text-align:start;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:12px;color:white}
    .note [hidden] {display:none!important}
    #bar {padding:7px 10px;font-size:12px;bottom:10px;z-index:3}
    #tip {white-space:pre-line;overflow-wrap:anywhere;max-width:min(350px,95vw);padding:7px 11px;font-size:12px;color:#c7f9df}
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
  function button(parent, label, fn, primary = false) {
    const node = make("button", parent, label);
    node.onclick = fn;
    if (primary) node.className = "primary";
    return node;
  }
  const tip = panel("tip");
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

  function layout() {
    const occupied = [];
    const bottom = innerHeight - (bar.hidden ? 0 : bar.offsetHeight + 16);
    for (const [item, card] of cards) {
      const rect = item.element.getBoundingClientRect();
      const node = card.node;
      node.hidden = item.element.isConnected && (rect.bottom < 0 || rect.top > innerHeight);
      if (node.hidden) continue;
      const w = node.offsetWidth, h = node.offsetHeight;
      const candidates = [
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
          overlap(rect) * 5 + Math.abs(left - rect.left) + Math.abs(top - rect.top);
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
    const title = make("strong", node);
    const pin = icon(node, "Save for this page", "M4 3h12l5 5v13H3V3h1M8 3v6h8V3M7 21v-8h10v8", collapse);
    pin.className = "pin";
    icon(node, "Remove note", "M6 6l12 12M18 6L6 18", remove);
    const input = make("textarea", node);
    input.rows = 2;
    input.dir = "auto";
    input.placeholder = "Describe your change…";
    input.setAttribute("aria-label", "Task");
    input.oninput = () => { item.task = input.value; };
    const summary = button(node, "", open);
    summary.className = "summary";
    summary.dir = "auto";
    function open() {
      node.classList.remove("saved");
      input.hidden = pin.hidden = false;
      summary.hidden = true;
      layout();
      input.focus({preventScroll:true});
    }
    function collapse() {
      if (!input.value.trim()) return input.focus();
      node.classList.add("saved");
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
      if (event.key === "Escape") input.blur();
    };
    cards.set(item, {node, title, open});
    open();
  }
  return {
    owns: event => event.target === host,
    note, layout,
    visible(on) { host.style.setProperty("display", on ? "block" : "none", "important"); },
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
    batch(items, copy) {
      for (const [item, card] of cards) {
        if (!items.includes(item)) {
          card.node.remove();
          cards.delete(item);
        } else {
          card.title.textContent = "#" + (items.indexOf(item) + 1) + " · " + item.element.localName;
        }
      }
      bar.replaceChildren();
      bar.hidden = !items.length;
      if (!items.length) return;
      attach();
      make("strong", bar, items.length + (items.length === 1 ? " element" : " elements"));
      button(bar, "Copy all", copy, true);
      layout();
    }
  };
}
