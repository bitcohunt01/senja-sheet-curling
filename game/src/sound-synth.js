// Synthesised sound, no audio files: stone rumble on pebbled ice, the granite
// click of contact, brush scrub while sweeping, and a small lantern-side
// cheer when an end is scored. M toggles mute.

export function createSoundSynth() {
  return { ctx: null, muted: false, rumbleGain: null, sweepGain: null };
}

export function ensureAudio(sound) {
  if (sound.ctx || typeof window === 'undefined') return sound.ctx;
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return null;
  sound.ctx = new AudioCtor();
  sound.rumbleGain = makeNoiseLoop(sound.ctx, 220, 0.0);
  sound.sweepGain = makeNoiseLoop(sound.ctx, 2600, 0.0);
  return sound.ctx;
}

function makeNoiseLoop(ctx, filterFreq, level) {
  const length = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  filter.Q.value = 0.7;
  const gain = ctx.createGain();
  gain.gain.value = level;
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start();
  return gain;
}

export function setRumbleLevel(sound, speed) {
  if (!sound.ctx || !sound.rumbleGain) return;
  const level = sound.muted ? 0 : Math.min(0.16, speed * 0.014);
  sound.rumbleGain.gain.setTargetAtTime(level, sound.ctx.currentTime, 0.08);
}

export function setSweepLevel(sound, sweeping) {
  if (!sound.ctx || !sound.sweepGain) return;
  const level = sound.muted || !sweeping ? 0 : 0.05;
  sound.sweepGain.gain.setTargetAtTime(level, sound.ctx.currentTime, 0.05);
}

export function playStoneClick(sound, impact) {
  if (!sound.ctx || sound.muted) return;
  const ctx = sound.ctx;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(1900 + Math.min(impact, 8) * 160, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(700, ctx.currentTime + 0.07);
  gain.gain.setValueAtTime(Math.min(0.35, 0.08 + impact * 0.045), ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + 0.13);
}

export function playReleaseWhoosh(sound) {
  if (!sound.ctx || sound.muted) return;
  const ctx = sound.ctx;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(240, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(520, ctx.currentTime + 0.25);
  gain.gain.setValueAtTime(0.06, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + 0.32);
}

export function playEndCheer(sound, big) {
  if (!sound.ctx || sound.muted) return;
  const ctx = sound.ctx;
  const notes = big ? [523, 659, 784, 1046] : [523, 659, 784];
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const start = ctx.currentTime + i * 0.13;
    osc.type = 'triangle';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.12, start + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.5);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.55);
  });
}

export function toggleMute(sound) {
  sound.muted = !sound.muted;
  if (sound.muted) {
    setRumbleLevel(sound, 0);
    setSweepLevel(sound, false);
  }
  return sound.muted;
}
