const DEFAULTS = { detail: "compact" };
const detailOptions = Array.from(document.querySelectorAll("[data-detail]"));
const manifestVersion = chrome.runtime.getManifest().version;
const versionLabel = document.getElementById("currentVersion");
const updateButton = document.getElementById("updateButton");
const downloadButton = document.getElementById("downloadButton");
const detailHint = document.getElementById("detailHint");
let selectedDetail = DEFAULTS.detail;
let statusTimer = null;

versionLabel.textContent = `v${manifestVersion}`;

chrome.storage.sync.get(DEFAULTS, (settings) => {
  selectDetail(settings.detail || DEFAULTS.detail, false);
});

for (const button of detailOptions) {
  button.addEventListener("click", () => selectDetail(button.dataset.detail, true));
}

updateButton.addEventListener("click", () => {
  checkForUpdatesOnly();
});

downloadButton.addEventListener("click", () => {
  if (!releaseLink) return;
  chrome.tabs.create({ url: releaseLink });
  showTemporaryStatus("Extract the ZIP, replace files and reload in Chrome.", 6000);
});
let releaseLink;

function defaultHintText() {
  return selectedDetail === "detailed" ? "Includes filtered HTML" : "Compact to save tokens";
}

function showTemporaryStatus(text, durationMs = 2400) {
  window.clearTimeout(statusTimer);
  detailHint.textContent = text;
  if (durationMs > 0) {
    statusTimer = window.setTimeout(() => {
      detailHint.textContent = defaultHintText();
    }, durationMs);
  }
}

function checkForUpdatesOnly() {
  updateButton.classList.add("checking");
  updateButton.disabled = true;
  showTemporaryStatus("Checking GitHub for updates…", 0);

  chrome.runtime.sendMessage({ type: "CHECK_FOR_UPDATE" }, (result) => {
    updateButton.classList.remove("checking");
    updateButton.disabled = false;

    if (chrome.runtime.lastError) {
      showTemporaryStatus("Update checker is unavailable");
      return;
    }

    renderUpdateStatus(result);

    if (result?.available) {
      showTemporaryStatus(`Update v${result.latestVersion} is available! Click download.`, 3200);
      return;
    }

    if (result?.status === "error") {
      showTemporaryStatus("Could not reach GitHub right now");
      return;
    }

    showTemporaryStatus(`Up to date (v${manifestVersion})`);
  });
}


chrome.runtime.sendMessage({ type: "GET_UPDATE_STATUS" }, (result) => {
  if (chrome.runtime.lastError) {
    updateButton.title = "Update checker is unavailable";
    updateButton.setAttribute("aria-label", updateButton.title);
    return;
  }
  renderUpdateStatus(result);
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === "local" && changes.githubUpdate) {
    renderUpdateStatus(changes.githubUpdate.newValue);
  }
});

function selectDetail(detail, save) {
  selectedDetail = VamberKeys.detailMode(detail);
  for (const button of detailOptions) {
    const active = button.dataset.detail === selectedDetail;
    button.classList.toggle("selected", active);
    button.setAttribute("aria-pressed", String(active));
  }
  window.clearTimeout(statusTimer);
  detailHint.textContent = defaultHintText();
  if (save) chrome.storage.sync.set({ detail: selectedDetail });
}

function renderUpdateStatus(result) {
  updateButton.disabled = false;
  downloadButton.disabled = false;
  downloadButton.classList.add("hidden");

  const displayedVersion = manifestVersion;
  versionLabel.textContent = `v${displayedVersion}`;

  if (!result || result.status === "error") {
    updateButton.title = result?.message || "Click to check for updates";
    updateButton.setAttribute("aria-label", updateButton.title);
    return;
  }

  if (result.available) {
    releaseLink = result.downloadUrl || result.releaseUrl;
    downloadButton.classList.remove("hidden");
    downloadButton.title = `Download ZIP for v${result.latestVersion}`;
    downloadButton.setAttribute("aria-label", downloadButton.title);
    updateButton.title = `Update v${result.latestVersion} is available. Click to re-check.`;
    updateButton.setAttribute("aria-label", updateButton.title);
    return;
  }

  updateButton.title = `Vamber AI v${displayedVersion} is up to date. Click to check for updates.`;
  updateButton.setAttribute("aria-label", updateButton.title);
}

document.querySelector("#configure").onclick = () => chrome.runtime.openOptionsPage();
function renderKeys(saved) {
  const keys = VamberKeys.normalize(saved);
  const list = document.querySelector(".shortcuts-list");
  list.replaceChildren();
  for (const [name, label] of Object.entries({ quickNote: "Quick note at cursor", note: "Add a note", ...VamberKeys.labels })) {
    if (name !== "note" && !keys[name]) continue;
    const row = document.createElement("div");
    row.className = "shortcut-row";
    const key = document.createElement("span");
    key.className = "shortcut-keys";
    const badge = document.createElement("kbd");
    badge.textContent = name === "quickNote" ? keys.quickNote :
      [VamberKeys.display(keys.modifier), keys[name], name === "note" && "Click"].filter(Boolean).join(" + ");
    key.append(badge);
    const desc = document.createElement("span");
    desc.className = "shortcut-desc";
    desc.textContent = label;
    row.append(key, desc);
    list.append(row);
  }
}
chrome.storage.sync.get("shortcuts").then(data => renderKeys(data.shortcuts));
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "sync" && changes.shortcuts) renderKeys(changes.shortcuts.newValue);
});

chrome.tabs.query({active:true, currentWindow:true}).then(async ([tab]) => {
  if (!/^https?:/.test(tab?.url)) return;
  const { hostname } = new URL(tab.url);
  const key = "paused:" + hostname;
  const site = document.querySelector("#site");
  const checkbox = site.querySelector("input");
  checkbox.checked = Boolean((await chrome.storage.local.get(key))[key]);
  checkbox.onchange = () => checkbox.checked ? chrome.storage.local.set({ [key]: true }) : chrome.storage.local.remove(key);
  site.querySelector("span").textContent = hostname;
  site.hidden = false;
});

const power = document.querySelector("#enabled");
function renderPower(on) {
  power.checked = on;
  power.disabled = false;
  document.querySelector(".brand p").textContent = on ? "UI context assistant" : "Off on all sites";
}
chrome.storage.local.get({ enabled: true }).then(data => renderPower(data.enabled));
power.onchange = () => chrome.storage.local.set({ enabled: power.checked });
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.enabled) renderPower(changes.enabled.newValue !== false);
});
