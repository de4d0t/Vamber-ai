const { defaults, labels, modifiers, display } = VamberKeys;
const form = document.querySelector("form");
const statusLine = document.querySelector("[role=status]");
const modifier = document.querySelector("#modifier");
const fields = { modifier };
for (const key of modifiers) modifier.add(new Option(display(key), key));
for (const [action, title] of Object.entries(labels)) {
  const label = document.createElement("label");
  label.className = "row";
  label.textContent = title;
  const select = document.createElement("select");
  select.add(new Option("Off", ""));
  for (const key of "ABCDEFGHIJKLMNOPQRSTUVWXYZ") select.add(new Option(key, key));
  fields[action] = select;
  label.append(select);
  document.querySelector("#actions").append(label);
}

function validate() {
  document.querySelector("#preview").textContent = display(modifier.value) + " + Click to copy";
  const used = Object.keys(labels).map(name => fields[name].value).filter(Boolean);
  for (const name of Object.keys(labels)) {
    const field = fields[name];
    field.setAttribute("aria-invalid", used.filter(key => key === field.value).length > 1);
  }
  const valid = new Set(used).size === used.length;
  statusLine.textContent = valid ? "" : "Choose a different letter for each highlighted action.";
  return valid;
}

function fill(keys) {
  for (const [name, field] of Object.entries(fields)) field.value = keys[name] ?? defaults[name];
  validate();
}
chrome.storage.sync.get({ shortcuts: defaults }).then(({ shortcuts }) => fill(shortcuts));
form.onchange = validate;
document.querySelector("#reset").onclick = () => {
  fill(defaults);
  statusLine.textContent = "Defaults restored. Save to apply.";
};
form.onsubmit = async event => {
  event.preventDefault();
  if (!validate()) return;
  const shortcuts = Object.fromEntries(Object.entries(fields).map(([name, field]) => [name, field.value]));
  try {
    await chrome.storage.sync.set({ shortcuts });
    statusLine.textContent = "Saved. Shortcuts are active in open tabs.";
  } catch {
    statusLine.textContent = "Could not save shortcuts. Please retry.";
  }
};
