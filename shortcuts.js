const PROBE_EVENT = "__vamber_probe__";
const VamberKeys = (() => {
  const defaults = { modifier: "Shift", edit: "E", capture: "S", append: "A", remove: "D", fix: "F", mobile: "M", design: "C", reset: "R" };
  const labels = { edit: "Write a task", capture: "Screenshot + text", append: "Toggle selection", remove: "Delete task", fix: "Fix task", mobile: "Mobile layout task", design: "Redesign task", reset: "Clear selection" };
  const modifiers = ["Shift", "Alt", "Control", "Meta", "Alt+Shift", "Control+Shift", "Control+Alt"];
  function matches(event, modifier) {
    const keys = modifier.split("+");
    return event.shiftKey === keys.includes("Shift") && event.altKey === keys.includes("Alt") &&
      event.ctrlKey === keys.includes("Control") && event.metaKey === keys.includes("Meta");
  }
  function display(modifier) {
    return modifier.replace("Control", "Ctrl").replace("Meta", "⌘ / Win").replace("+", " + ");
  }
  return { defaults, labels, modifiers, matches, display };
})();
