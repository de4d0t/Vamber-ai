chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (sender.tab || message.type !== "WRITE_PNG" || message.id !== location.hash.slice(1)) return false;
  const data = Uint8Array.from(atob(message.png), char => char.charCodeAt(0));
  const blob = new Blob([data], {type:"image/png"});
  navigator.clipboard.write([new ClipboardItem({"image/png":blob, "text/plain":new Blob([message.text], {type:"text/plain"})})])
    .then(() => respond({ok:true}), () => respond({ok:false}));
  return true;
});
function ready() {
  chrome.runtime.sendMessage({type:"CLIPBOARD_READY"}).catch(() => {});
}
if (document.hasFocus()) ready();
else window.addEventListener("focus", ready, {once:true});
