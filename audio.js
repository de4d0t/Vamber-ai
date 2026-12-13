const audio = new AudioContext();

async function play(frequency) {
  await audio.resume();
  const tone = audio.createOscillator();
  const volume = audio.createGain();
  const now = audio.currentTime + 0.05;
  tone.frequency.value = frequency === 880 ? 880 : 620;
  volume.gain.setValueAtTime(0, now);
  volume.gain.linearRampToValueAtTime(0.15, now + 0.01);
  volume.gain.linearRampToValueAtTime(0.09, now + 0.09);
  volume.gain.exponentialRampToValueAtTime(0.0001, now + 0.21);
  tone.connect(volume).connect(audio.destination);
  tone.start(now);
  tone.stop(now + 0.22);
}

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (message?.type !== "PLAY_CHIME" || sender.tab) return;
  play(message.frequency).then(() => reply(true), () => reply(false));
  return true;
});
