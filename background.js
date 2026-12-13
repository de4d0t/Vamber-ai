importScripts("capture.js");

const RELEASE_API = "https://api.github.com/repos/de4d0t/Vamber-ai/releases/latest";

const RELEASE_CHECK_ALARM = "github-release-check";
const CHECK_PERIOD_MINUTES = 60;
const DEFAULT_TITLE = "Vamber AI — UI Context";

chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.remove(["otaContentScript", "githubUpdate", "historyDays", "historyItems"]);
  chrome.storage.local.get(null).then(data => {
    const oldPauses = Object.keys(data).filter(key => key.startsWith("paused:"));
    if (oldPauses.length) return chrome.storage.local.remove(oldPauses);
  });
  scheduleReleaseChecks();
  checkForUpdate();
});

chrome.runtime.onStartup.addListener(() => {
  scheduleReleaseChecks();
  checkForUpdate();
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === RELEASE_CHECK_ALARM) {
    checkForUpdate();
  }
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === "GET_UPDATE_STATUS") {
    chrome.storage.local.get("githubUpdate", ({ githubUpdate }) => {
      const manifestVersion = chrome.runtime.getManifest().version;
      const maxAge = CHECK_PERIOD_MINUTES * 60_000;
      const isStale =
        !githubUpdate?.checkedAt ||
        githubUpdate.manifestVersion !== manifestVersion ||
        Date.now() - githubUpdate.checkedAt > maxAge;
      if (isStale) {
        checkForUpdate().then(sendResponse);
      } else {
        sendResponse(githubUpdate);
      }
    });
    return true;
  }

  if (message?.type === "CHECK_FOR_UPDATE") {
    checkForUpdate().then(sendResponse);
    return true;
  }

  return false;
});

function scheduleReleaseChecks() {
  chrome.alarms.create(RELEASE_CHECK_ALARM, { periodInMinutes: CHECK_PERIOD_MINUTES });
}

async function checkForUpdate() {
  const manifestVersion = chrome.runtime.getManifest().version;
  try {
    const response = await fetch(RELEASE_API, {
      headers: { Accept: "application/vnd.github+json" },
      cache: "no-store"
    });

    if (response.status === 404) {
      const result = {
        status: "none",
        available: false,
        manifestVersion,
        checkedAt: Date.now()
      };
      await saveUpdateStatus(result);
      return result;
    }
    if (!response.ok) throw new Error(`GitHub returned ${response.status}`);

    const release = await response.json();
    if (!/^v\d+\.\d+\.\d+$/.test(release.tag_name)) throw new Error("Invalid release tag");
    const latestVersion = normalizeVersion(release.tag_name);
    const available = compareVersions(latestVersion, manifestVersion) > 0;
    const zipName = `vamber-ai-${release.tag_name}.zip`;
    const downloadUrl = release.assets?.find(asset => asset.name === zipName)?.browser_download_url;

    const result = {
      status: "checked",
      available,
      manifestVersion,
      latestVersion,
      tagName: release.tag_name || `v${latestVersion}`,
      releaseUrl: release.html_url,
      downloadUrl,
      releaseName: release.name || "",
      checkedAt: Date.now()
    };
    await saveUpdateStatus(result);
    return result;
  } catch (error) {
    const previous = await chrome.storage.local.get("githubUpdate");
    const cached = previous.githubUpdate;
    if (cached?.manifestVersion === manifestVersion && cached.available && compareVersions(cached.latestVersion, manifestVersion) > 0) {
      await updateBadge(cached);
      return { ...cached, manifestVersion };
    }
    const result = {
      status: "error",
      available: false,
      manifestVersion,
      message: "Could not reach GitHub. Try again later.",
      checkedAt: Date.now()
    };
    await saveUpdateStatus(result);
    console.warn("Vamber AI release check failed:", error);
    return result;
  }
}

async function saveUpdateStatus(status) {
  await chrome.storage.local.set({ githubUpdate: status });
  await updateBadge(status);
}

async function updateBadge(status) {
  if (status.available) {
    await chrome.action.setBadgeBackgroundColor({ color: "#06b6d4" });
    await chrome.action.setBadgeText({ text: "NEW" });
    await chrome.action.setTitle({ title: `Vamber AI — Update available: v${status.latestVersion}` });
    return;
  }
  await chrome.action.setBadgeText({ text: "" });
  await chrome.action.setTitle({ title: DEFAULT_TITLE });
}

function normalizeVersion(version) {
  return String(version || "").replace(/^v/i, "").split("-")[0];
}

function compareVersions(left, right) {
  const a = normalizeVersion(left).split(".").map((part) => Number.parseInt(part, 10) || 0);
  const b = normalizeVersion(right).split(".").map((part) => Number.parseInt(part, 10) || 0);
  for (let index = 0; index < Math.max(a.length, b.length); index += 1) {
    const difference = (a[index] || 0) - (b[index] || 0);
    if (difference !== 0) return Math.sign(difference);
  }
  return 0;
}

let creatingAudio;
async function playChime(frequency) {
  const { soundLevel, soundMuted } = await chrome.storage.sync.get({soundLevel: 50, soundMuted: false});
  if (soundMuted || !soundLevel) return true;
  if (!await chrome.offscreen.hasDocument()) {
    creatingAudio ??= chrome.offscreen.createDocument({
      url: "audio.html",
      reasons: ["AUDIO_PLAYBACK"],
      justification: "Play short tones when opening and copying tasks."
    }).finally(() => { creatingAudio = null; });
  }
  await creatingAudio;
  return chrome.runtime.sendMessage({type: "PLAY_CHIME", frequency, level: soundLevel});
}

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (message?.type !== "TASK_CHIME" || !sender.tab) return;
  playChime(message.frequency).then(reply, error => {
    console.warn("Vamber AI audio:", error);
    reply(false);
  });
  return true;
});
