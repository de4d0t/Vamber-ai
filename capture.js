// Only return the visible part of the requested element, and only to the active top frame.
async function captureElement(sender, box) {
  const tab = sender.tab;
  if (!tab || sender.frameId !== 0 || !/^https?:/.test(sender.url)) throw Error("Select in the main page");
  const isCurrent = async () => {
    const [active] = await chrome.tabs.query({ active: true, windowId: tab.windowId });
    return active?.id === tab.id;
  };
  if (!await isCurrent()) throw Error("Tab changed");
  const image = await chrome.tabs.captureVisibleTab(tab.windowId, { format: "png" });
  if (!await isCurrent()) throw Error("Tab changed");
  const bitmap = await createImageBitmap(await (await fetch(image)).blob());
  try {
    const x = bitmap.width / box.viewportWidth;
    const y = bitmap.height / box.viewportHeight;
    const left = Math.max(0, Math.ceil(box.left * x));
    const top = Math.max(0, Math.ceil(box.top * y));
    const width = Math.min(bitmap.width, Math.floor(box.right * x)) - left;
    const height = Math.min(bitmap.height, Math.floor(box.bottom * y)) - top;
    if (!(width > 0 && height > 0)) throw Error("Outside viewport");
    const canvas = new OffscreenCanvas(width, height);
    canvas.getContext("2d").drawImage(bitmap, -left, -top);
    const bytes = new Uint8Array(await (await canvas.convertToBlob()).arrayBuffer());
    let data = "";
    for (let i = 0; i < bytes.length; i += 32768) data += String.fromCharCode(...bytes.subarray(i, i + 32768));
    return btoa(data);
  } finally {
    bitmap.close();
  }
}

chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (message.type === "COPY_CAPTURE" && sender.frameId === 0 && sender.tab && sender.url.startsWith("http://")) {
    copyFromExtensionTab(message.png, message.text, sender.tab).then(respond, () => respond({ok:false}));
    return true;
  }
  if (message.type !== "CAPTURE_ELEMENT") return false;
  captureElement(sender, message.box).then(png => respond({ png }), error => respond({ error: error.message }));
  return true;
});


// HTTP pages lack the async image clipboard API. Keep the PNG in memory until
// a focused extension page can write it, then close that temporary tab.
async function copyFromExtensionTab(png, text, source) {
  const id = crypto.randomUUID();
  const url = chrome.runtime.getURL("clipboard.html#" + id);
  const tab = await chrome.tabs.create({url:"about:blank", active:false, windowId:source.windowId, openerTabId:source.id});
  try {
    const ready = await new Promise(resolve => {
      const finish = ok => {
        clearTimeout(timer);
        chrome.runtime.onMessage.removeListener(listener);
        resolve(ok);
      };
      const listener = (message, sender) => {
        if (sender.tab?.id === tab.id && sender.url === url && message.type === "CLIPBOARD_READY") finish(true);
      };
      const timer = setTimeout(() => finish(false), 5000);
      chrome.runtime.onMessage.addListener(listener);
      chrome.tabs.update(tab.id, {url, active:true}).catch(() => finish(false));
    });
    if (!ready) return {ok:false};
    return await chrome.runtime.sendMessage({type:"WRITE_PNG", id, png, text});
  } finally {
    await chrome.tabs.remove(tab.id).catch(() => {});
  }
}
