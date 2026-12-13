// Synthesised WebAudio blips — no audio files, no network.
let ctx = null;
export function beep(freq, dur = 0.12, type = 'square', gain = 0.05) {
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + dur);
  } catch { /* audio is decoration */ }
}
export const sfx = {
  select: () => beep(660, 0.07),
  move: () => beep(330, 0.1, 'triangle'),
  hit: () => { beep(160, 0.16, 'sawtooth', 0.07); beep(90, 0.2, 'square', 0.05); },
  fire: () => beep(70, 0.5, 'sawtooth', 0.06),
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, 0.22, 'triangle', 0.07), i * 140)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => beep(f, 0.25, 'triangle', 0.07), i * 160)),
};
