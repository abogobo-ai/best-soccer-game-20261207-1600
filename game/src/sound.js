// Procedural sound from the WebAudio API — no audio files. A referee's whistle (two-tone
// square blip), the thump of a kick (a short filtered noise burst whose weight follows the
// strike), and a crowd roar (filtered noise that swells on a goal). The engine stays silent
// until the first user gesture creates the context, as browsers require.
export function createSoundEngine() {
  let ctx = null;
  let master = null;
  function ensure() {
    if (ctx) return true;
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return false;
    ctx = new AudioCtor();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    return true;
  }
  function noiseBuffer(seconds) {
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    return buffer;
  }
  return {
    unlock() {
      if (ensure() && ctx.state === 'suspended') ctx.resume();
    },
    whistle(long = false) {
      if (!ensure()) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(2350, t);
      osc.frequency.linearRampToValueAtTime(2100, t + (long ? 0.7 : 0.25));
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + (long ? 0.75 : 0.3));
      osc.connect(gain).connect(master);
      osc.start(t);
      osc.stop(t + (long ? 0.8 : 0.35));
    },
    kick(strength = 0.7) {
      if (!ensure()) return;
      const t = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer(0.09);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 300 + strength * 500;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.25 * strength + 0.05, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      src.connect(filter).connect(gain).connect(master);
      src.start(t);
    },
    // The crowd's sharp intake of breath when a shot flies just over the bar.
    nearMiss() {
      if (!ensure()) return;
      const t = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer(0.7);
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1400, t);
      filter.frequency.exponentialRampToValueAtTime(700, t + 0.6);
      filter.Q.value = 1.1;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.exponentialRampToValueAtTime(0.16, t + 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.7);
      src.connect(filter).connect(gain).connect(master);
      src.start(t);
      src.stop(t + 0.75);
    },
    cheer() {
      if (!ensure()) return;
      const t = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer(1.6);
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 900;
      filter.Q.value = 0.6;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.exponentialRampToValueAtTime(0.30, t + 0.25);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 1.8);
      src.connect(filter).connect(gain).connect(master);
      src.start(t);
      src.stop(t + 1.9);
    },
  };
}
