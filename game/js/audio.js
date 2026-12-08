// audio.js — tiny WebAudio synth: whistle, kicks, crowd and lantern chimes.

let context = null;
let crowdGain = null;

export function ensureAudio() {
  if (context) { if (context.state === "suspended") context.resume(); return; }
  try {
    context = new (window.AudioContext || window.webkitAudioContext)();
    const length = context.sampleRate * 2;
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) { last = last * 0.98 + (Math.random() * 2 - 1) * 0.02; data[i] = last * 3; }
    const source = context.createBufferSource();
    source.buffer = buffer; source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = "bandpass"; filter.frequency.value = 700; filter.Q.value = 0.4;
    crowdGain = context.createGain(); crowdGain.gain.value = 0.012;
    source.connect(filter).connect(crowdGain).connect(context.destination);
    source.start();
  } catch { context = null; }
}

export function setCrowdEnergy(energy) {
  if (context && crowdGain) crowdGain.gain.setTargetAtTime(0.008 + energy * 0.05, context.currentTime, 0.25);
}

function tone(freq, seconds, type = "sine", volume = 0.12, slideTo = null) {
  if (!context) return;
  const osc = context.createOscillator();
  const gain = context.createGain();
  const now = context.currentTime;
  osc.type = type; osc.frequency.setValueAtTime(freq, now);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + seconds);
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
  osc.connect(gain).connect(context.destination);
  osc.start(now); osc.stop(now + seconds + 0.02);
}

export function playWhistle(long = false) {
  tone(2350, long ? 0.7 : 0.22, "square", 0.035, 2200);
  if (long) setTimeout(() => tone(2350, 0.5, "square", 0.035, 2200), 260);
}
export function playKick(power = 0.5) { tone(120 + power * 60, 0.12, "sine", 0.16, 55); }
export function playPass() { tone(180, 0.08, "sine", 0.08, 90); }
export function playTackle() { tone(90, 0.16, "triangle", 0.14, 45); }
export function playPost() { tone(620, 0.5, "triangle", 0.1, 590); }
export function playGoalCheer() {
  [523, 659, 784, 1046].forEach((freq, i) => setTimeout(() => tone(freq, 0.5, "triangle", 0.1), i * 110));
  if (context && crowdGain) {
    crowdGain.gain.setTargetAtTime(0.11, context.currentTime, 0.08);
    crowdGain.gain.setTargetAtTime(0.025, context.currentTime + 1.6, 0.8);
  }
}
export function playSave() { tone(340, 0.18, "triangle", 0.1, 210); }
