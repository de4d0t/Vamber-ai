const historyToggle = document.querySelector("#history-enabled");
const search = document.querySelector("#search");
const entries = document.querySelector("#entries");
const retention = document.querySelector("#retention");

async function renderHistory() {
  const { historyDays = 0, historyItems = [] } = await chrome.storage.local.get(["historyDays", "historyItems"]);
  historyToggle.checked = Boolean(historyDays);
  document.querySelector("#history-controls").hidden = !historyDays;
  retention.value = String(historyDays || 1);
  entries.replaceChildren();
  const items = historyItems.filter(item => Date.now() - item.time < historyDays * 86400000);
  if (items.length !== historyItems.length) await chrome.storage.local.set({historyItems: items});
  for (const item of items) {
    if (!item.text.toLowerCase().includes(search.value.toLowerCase())) continue;
    const row = document.createElement("div");
    row.className = "row";
    const description = document.createElement("span");
    description.textContent = item.text.slice(0, 90);
    description.title = item.text;
    const copy = document.createElement("button");
    copy.textContent = "Copy";
    copy.onclick = async () => {
      await navigator.clipboard.writeText(item.text);
      copy.textContent = "Copied";
    };
    const remove = document.createElement("button");
    remove.textContent = "Delete";
    remove.onclick = async () => {
      const data = await chrome.storage.local.get({historyItems: []});
      await chrome.storage.local.set({historyItems: data.historyItems.filter(entry => entry.time !== item.time)});
    };
    row.append(description, copy, remove);
    entries.append(row);
  }
}
historyToggle.onchange = () => chrome.storage.local.set(historyToggle.checked ?
  {historyDays: Number(retention.value)} : {historyDays: 0, historyItems: []});
retention.onchange = () => chrome.storage.local.set({historyDays: Number(retention.value)});
document.querySelector("#clear-history").onclick = () => chrome.storage.local.set({historyItems: []});
search.oninput = renderHistory;
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && (changes.historyItems || changes.historyDays)) renderHistory();
});
renderHistory();
