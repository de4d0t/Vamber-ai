// Shared by the settings preview and the offscreen player.
function taskTone(copied, level, rate) {
  const samples = new Float32Array(Math.ceil(rate * (copied ? 0.44 : 0.29)));
  const gain = Math.max(0, Math.min(100, level)) * 0.004;
  function bell(start, hz, strength, decay) {
    for (let i = Math.round(start * rate); i < samples.length; i++) {
      const t = i / rate - start;
      const phase = 2 * Math.PI * hz * t;
      const envelope = Math.min(1, t / 0.006, (samples.length - i) / (rate * 0.03));
      samples[i] += gain * strength * envelope * Math.exp(-t / decay) *
        (Math.sin(phase) + 0.18 * Math.sin(2.01 * phase) * Math.exp(-40 * t)
        + 0.07 * Math.sin(3 * phase) * Math.exp(-65 * t));
    }
  }
  if (copied) {
    bell(0, 659.26, 0.76, 0.065);
    bell(0.098, 987.77, 0.72, 0.083);
    bell(0.098, 493.88, 0.24, 0.085);
  } else {
    bell(0, 493.88, 0.9, 0.066);
    bell(0.022, 739.99, 0.33, 0.057);
  }
  return samples;
}

let soundContext;
async function playTaskTone(copied, level) {
  if (!level) return;
  const ctx = soundContext ??= new AudioContext();
  await ctx.resume();
  const samples = taskTone(copied, level, ctx.sampleRate);
  const source = ctx.createBufferSource();
  source.buffer = ctx.createBuffer(1, samples.length, ctx.sampleRate);
  source.buffer.copyToChannel(samples, 0);
  source.connect(ctx.destination);
  source.start(ctx.currentTime + 0.05);
}
