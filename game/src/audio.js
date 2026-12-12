'use strict';
/* Ember Atlas — synthesised sound. No audio assets: every blip is a short
   WebAudio oscillator envelope, created lazily on first interaction. */
window.EA = window.EA || {};

EA.sound = (function () {
  let ctx = null;
  let muted = false;
  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, gain, slideTo, delay) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime + (delay || 0);
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    g.gain.setValueAtTime(gain || 0.08, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }
  return {
    get muted() { return muted; },
    toggle() { muted = !muted; return muted; },
    unlock() { ensure(); },
    play(name) {
      if (muted) return;
      switch (name) {
        case 'card': tone(520, 0.09, 'triangle', 0.06, 760); break;
        case 'hit': tone(180, 0.14, 'sawtooth', 0.07, 70); break;
        case 'block': tone(300, 0.12, 'square', 0.04, 420); break;
        case 'hurt': tone(140, 0.2, 'sawtooth', 0.08, 60); break;
        case 'die': tone(420, 0.35, 'triangle', 0.07, 60); break;
        case 'gold': tone(990, 0.08, 'sine', 0.05); tone(1320, 0.12, 'sine', 0.05, null, 0.07); break;
        case 'relic': [523, 659, 784].forEach((f, i) => tone(f, 0.16, 'triangle', 0.06, null, i * 0.09)); break;
        case 'turn': tone(392, 0.1, 'triangle', 0.05, 523); break;
        case 'win': [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.07, null, i * 0.12)); break;
        case 'lose': [392, 330, 262, 196].forEach((f, i) => tone(f, 0.26, 'triangle', 0.07, null, i * 0.15)); break;
        case 'click': tone(700, 0.05, 'sine', 0.035); break;
        default: break;
      }
    },
  };
})();
