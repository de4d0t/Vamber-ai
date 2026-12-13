const DEFAULTS = { detail: "compact" };
const detailOptions = Array.from(document.querySelectorAll("[data-detail]"));
const manifestVersion = chrome.runtime.getManifest().version;
const versionLabel = document.getElementById("currentVersion");
const updateButton = document.getElementById("updateButton");
const downloadButton = document.getElementById("downloadButton");
const powerButton = document.getElementById("powerButton");
const detailHint = document.getElementById("detailHint");
let selectedDetail = DEFAULTS.detail;
let statusTimer = null;

versionLabel.textContent = `v${manifestVersion}`;

async function loadMode() {
  const [settings, local] = await Promise.all([
    chrome.storage.sync.get(DEFAULTS), chrome.storage.local.get({enabled: true})
  ]);
  selectDetail(local.enabled ? settings.detail : "off", false);
}
loadMode();
powerButton.addEventListener("click", async () => {
  powerButton.disabled = true;
  try {
    await chrome.storage.local.set({enabled: selectedDetail === "off"});
  } finally {
    await loadMode();
  }
});
chrome.storage.onChanged.addListener((changes, area) => {
  if ((area === "local" && changes.enabled) || (area === "sync" && changes.detail)) loadMode();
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
  if (selectedDetail === "off") return "Off on all sites";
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
  selectedDetail = detail === "off" ? "off" : VamberKeys.detailMode(detail);
  const enabled = selectedDetail !== "off";
  powerButton.setAttribute("aria-pressed", String(enabled));
  powerButton.title = enabled ? "Turn Vamber AI off" : "Turn Vamber AI on";
  powerButton.disabled = false;
  for (const button of detailOptions) {
    const active = button.dataset.detail === selectedDetail;
    button.classList.toggle("selected", active);
    button.setAttribute("aria-pressed", String(active));
  }
  window.clearTimeout(statusTimer);
  detailHint.textContent = defaultHintText();
  if (save) {
    if (selectedDetail !== "off") chrome.storage.sync.set({ detail: selectedDetail });
    chrome.storage.local.set({ enabled: selectedDetail !== "off" });
  }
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
  for (const [name, label] of Object.entries({ note: "Add a note", ...VamberKeys.labels })) {
    if (name !== "note" && !keys[name]) continue;
    const row = document.createElement("div");
    row.className = "shortcut-row";
    const key = document.createElement("span");
    key.className = "shortcut-keys";
    const badge = document.createElement("kbd");
    badge.textContent = [VamberKeys.display(keys.modifier), keys[name], name === "note" && "Click"].filter(Boolean).join(" + ");
    key.append(badge);
    if (name === "note" && keys.quickNote) {
      const quick = document.createElement("kbd");
      quick.textContent = keys.quickNote;
      key.append(" OR ", quick);
    }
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
