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
  if (message.type !== "CAPTURE_ELEMENT") return false;
  captureElement(sender, message.box).then(png => respond({ png }), () => respond({ error: true }));
  return true;
});
