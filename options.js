const { defaults, labels, modifiers, display } = VamberKeys;
const form = document.querySelector("form");
const statusLine = document.querySelector("[role=status]");
const modifier = document.querySelector("#modifier");
const fields = { modifier, quickNote: document.querySelector("#quickNote") };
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
  document.querySelector("#preview").textContent = display(modifier.value) + " + Click to open a task";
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
chrome.storage.sync.get({ shortcuts: defaults }).then(({ shortcuts }) => fill(VamberKeys.normalize(shortcuts)));
form.onchange = async () => {
  if (!validate()) return;
  const shortcuts = Object.fromEntries(Object.entries(fields).map(([name, field]) => [name, field.value]));
  try {
    await chrome.storage.sync.set({ shortcuts });
    statusLine.textContent = "Applied to open tabs.";
  } catch {
    statusLine.textContent = "Could not apply shortcuts. Please retry.";
  }
};

const level = document.querySelector("#level");
const mute = document.querySelector("#mute");
const previews = document.querySelectorAll("#sound button");
function showSound() {
  document.querySelector("output").textContent = level.value + "%";
  level.disabled = mute.checked;
  for (const button of previews) button.disabled = mute.checked || !level.valueAsNumber;
}
chrome.storage.sync.get({ soundLevel: 50, soundMuted: false }).then(settings => {
  level.value = settings.soundLevel;
  mute.checked = settings.soundMuted;
  showSound();
});
level.oninput = showSound;
level.onchange = mute.onchange = async () => {
  showSound();
  try {
    await chrome.storage.sync.set({soundLevel: level.valueAsNumber, soundMuted: mute.checked});
  } catch {
    statusLine.textContent = "Could not save sound settings.";
  }
};
for (const button of previews) {
  button.onclick = () => playTaskTone(button.id === "copied", level.valueAsNumber);
}
