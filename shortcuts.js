const PROBE_EVENT = "__vamber_probe__";
const VamberKeys = (() => {
  const defaults = { modifier: "Shift", quickNote: "F2", capture: "S", append: "A", remove: "D", fix: "F" };
  const labels = { append: "Multi task", remove: "Delete task", fix: "Fix task", capture: "Screenshot task" };
  function normalize(saved = {}) {
    const keys = { ...defaults };
    for (const name of Object.keys(defaults)) keys[name] = saved[name] ?? defaults[name];
    return keys;
  }
  const modifiers = ["Shift", "Alt", "Control", "Meta", "Alt+Shift", "Control+Shift", "Control+Alt"];
  function matches(event, modifier) {
    const keys = modifier.split("+");
    return event.shiftKey === keys.includes("Shift") && event.altKey === keys.includes("Alt") &&
      event.ctrlKey === keys.includes("Control") && event.metaKey === keys.includes("Meta");
  }
  function display(modifier) {
    return modifier.replace("Control", "Ctrl").replace("Meta", "⌘ / Win").replace("+", " + ");
  }
  function detailMode(value) {
    return ["detailed", "design", "debug"].includes(value) ? "detailed" : "compact";
  }
  return { detailMode, normalize, defaults, labels, modifiers, matches, display };
})();
