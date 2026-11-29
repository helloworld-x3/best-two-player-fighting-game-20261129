// Rooftop Rumble: sound effects, synthesised with WebAudio. No audio files,
// nothing fetched: a few oscillators and noise bursts shaped into thwacks,
// blocks, whooshes and a round bell. Silent until the first key press.
let context = null;
let muted = false;

export function unlockAudio() {
  try {
    if (!context) context = new (window.AudioContext || window.webkitAudioContext)();
    if (context.state === 'suspended') void context.resume();
  } catch {
    context = null;
  }
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function tone({ type = 'sine', from = 440, to = 220, seconds = 0.12, gain = 0.2, when = 0 }) {
  if (!context || muted) return;
  const t0 = context.currentTime + when;
  const osc = context.createOscillator();
  const amp = context.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + seconds);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
  osc.connect(amp).connect(context.destination);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.02);
}

function noise({ seconds = 0.08, gain = 0.25, low = 1200, when = 0 }) {
  if (!context || muted) return;
  const t0 = context.currentTime + when;
  const length = Math.max(1, Math.floor(context.sampleRate * seconds));
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = context.createBufferSource();
  source.buffer = buffer;
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = low;
  const amp = context.createGain();
  amp.gain.value = gain;
  source.connect(filter).connect(amp).connect(context.destination);
  source.start(t0);
}

export const sfx = {
  hit(heavy) {
    noise({ seconds: heavy ? 0.16 : 0.09, gain: heavy ? 0.5 : 0.3, low: heavy ? 900 : 1600 });
    tone({ type: 'triangle', from: heavy ? 220 : 320, to: 70, seconds: heavy ? 0.2 : 0.1, gain: heavy ? 0.4 : 0.25 });
  },
  block() {
    tone({ type: 'square', from: 880, to: 660, seconds: 0.06, gain: 0.12 });
    noise({ seconds: 0.05, gain: 0.12, low: 3200 });
  },
  whoosh() {
    noise({ seconds: 0.12, gain: 0.1, low: 2400 });
  },
  jump() {
    tone({ type: 'sine', from: 280, to: 520, seconds: 0.12, gain: 0.1 });
  },
  bell() {
    tone({ type: 'sine', from: 1180, to: 1170, seconds: 0.7, gain: 0.22 });
    tone({ type: 'sine', from: 1760, to: 1750, seconds: 0.5, gain: 0.1, when: 0.02 });
  },
  ko() {
    noise({ seconds: 0.5, gain: 0.5, low: 700 });
    tone({ type: 'sawtooth', from: 160, to: 40, seconds: 0.6, gain: 0.35 });
    tone({ type: 'sine', from: 1180, to: 1170, seconds: 0.9, gain: 0.2, when: 0.35 });
  },
};
