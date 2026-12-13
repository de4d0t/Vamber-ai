chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (message?.type !== "PLAY_CHIME" || sender.tab) return;
  playTaskTone(message.frequency === 880, message.level).then(() => reply(true), () => reply(false));
  return true;
});
