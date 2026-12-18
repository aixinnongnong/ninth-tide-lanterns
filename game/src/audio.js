// Synthesised sound: card slides, hits, freezes, victory chimes and a
// slow harbour pad. WebAudio only — no audio files, no network.

let ctx = null;
let muted = false;
let padNodes = null;

export function setMuted(value) {
  muted = value;
  if (muted && padNodes) { padNodes.gain.gain.value = 0; }
  if (!muted && padNodes && ctx) { padNodes.gain.gain.value = 0.05; }
}
export function isMuted() { return muted; }

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.16, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(dur, gain = 0.12, freq = 900, delay = 0) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const buffer = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const g = ac.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  click: () => tone(660, 0.07, 'triangle', 0.1),
  draw: () => noise(0.14, 0.07, 2400),
  play: () => { noise(0.16, 0.1, 1600); tone(392, 0.16, 'triangle', 0.12); },
  summon: () => { tone(262, 0.28, 'sine', 0.16, 523); noise(0.2, 0.06, 900); },
  attack: () => noise(0.18, 0.16, 500),
  hit: () => { tone(140, 0.2, 'square', 0.1, 70); noise(0.16, 0.14, 700); },
  heroHit: () => { tone(98, 0.34, 'sawtooth', 0.14, 55); noise(0.24, 0.16, 420); },
  death: () => tone(330, 0.42, 'triangle', 0.14, 82),
  freeze: () => { tone(1568, 0.3, 'sine', 0.1, 2093); noise(0.22, 0.05, 5200); },
  heal: () => { tone(523, 0.3, 'sine', 0.12); tone(784, 0.36, 'sine', 0.1, null, 0.1); },
  buff: () => tone(440, 0.24, 'triangle', 0.12, 880),
  ward: () => tone(1175, 0.26, 'sine', 0.12, 1568),
  error: () => tone(196, 0.18, 'square', 0.08, 147),
  turn: () => { tone(587, 0.18, 'triangle', 0.1); tone(880, 0.22, 'triangle', 0.1, null, 0.09); },
  victory: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.55, 'triangle', 0.15, null, i * 0.14)),
  defeat: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.6, 'triangle', 0.14, null, i * 0.2)),
};

// A two-chord harbour pad that drifts under the menus and duels.
export function startPad() {
  const ac = ensure();
  if (!ac || padNodes) return;
  const gain = ac.createGain();
  gain.gain.value = muted ? 0 : 0.05;
  gain.connect(ac.destination);
  const freqs = [110, 164.8, 220, 277.2];
  const oscs = freqs.map((f, i) => {
    const osc = ac.createOscillator();
    osc.type = i % 2 ? 'sine' : 'triangle';
    osc.frequency.value = f;
    const lfo = ac.createOscillator();
    lfo.frequency.value = 0.05 + i * 0.037;
    const lfoGain = ac.createGain();
    lfoGain.gain.value = f * 0.006;
    lfo.connect(lfoGain).connect(osc.frequency);
    osc.connect(gain);
    osc.start();
    lfo.start();
    return osc;
  });
  padNodes = { gain, oscs };
}
