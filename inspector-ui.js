function createInspectorUI(cancelGroup, copyGroup) {
  let audio;
  async function chime(frequency = 620) {
    try {
      audio ??= new AudioContext();
      if (audio.state === "suspended") await audio.resume();
      const tone = audio.createOscillator();
      const volume = audio.createGain();
      const now = audio.currentTime;
      tone.frequency.value = frequency;
      volume.gain.setValueAtTime(0, now);
      volume.gain.linearRampToValueAtTime(0.03, now + 0.008);
      volume.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
      tone.connect(volume).connect(audio.destination);
      tone.start(now);
      tone.stop(now + 0.1);
    } catch { /* Audio may be blocked by the browser. */ }
  }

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
    .editor {border-top-right-radius:0}
    .editor .handle {position:absolute;left:-1px;right:-1px;bottom:100%;display:flex;pointer-events:none}
    .editor .handle button {pointer-events:auto;width:30px;height:25px;background:#142237;
      border:1px solid #30425a;border-bottom:0;border-radius:10px 10px 0 0;box-shadow:0 -3px 8px #0002}
    .editor:focus-within .handle button {border-color:#6ee7b7}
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
    icon(controls, shared ? "Cancel multi task" : "Remove task", "M6 6l12 12M18 6L6 18", remove);
    const input = make("textarea", node);
    input.rows = 2;
    input.dir = "auto";
    input.placeholder = shared ? "Task for all elements…" : "Write a task…";
    input.setAttribute("aria-label", shared ? "Multi task" : "Task");
    function open() {
      layout();
      input.focus({preventScroll:true});
    }
    node.onkeydown = event => event.stopPropagation();
    return { input, open, controls };
  }

  function note(item, remove) {
    if (cards.has(item)) return cards.get(item).open();
    attach();
    const node = make("section", root);
    node.className = "note";
    const {input, open, controls} = createEditor(node, remove);
    input.value = item.task;
    input.onkeydown = event => {
      if (event.key !== "Enter" || event.isComposing || event.shiftKey ||
          event.altKey || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      if (event.repeat) return;
      const visible = [...cards.values()].filter(card => !card.node.hidden);
      if (visible.length === 1 && bar.hidden) return void copyGroup();

      // Keep the task in the request after closing its editor.
      const next = visible[(visible.indexOf(item.card) + 1) % visible.length];
      cards.delete(item);
      item.card = null;
      node.remove();
      if (visible.length > 1) next.open();
      else group.open();
    };
    input.oninput = () => { item.task = input.value; };
    item.card = {node, open, controls};
    cards.set(item, item.card);
    open();
    chime();
  }
  return {
    chime,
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
      if (bar.hidden && items.some(item => item.multi)) chime();
      bar.hidden = !items.some(item => item.multi);
      if (bar.hidden) task.value = "";
      else attach();
      items.forEach(item => {
        if (!item.card) return;
        const field = item.card.node.querySelector("textarea");
        field.placeholder = item.screenshot ? "Screenshot task…" : "Write a task…";
        field.title = item.screenshot ? "Ctrl + C copies this element’s screenshot and all task text" : "";
        if (!cards.has(item)) {
          root.append(item.card.node);
          cards.set(item, item.card);
        }
      });
      layout();
    }
  };
}
