'use strict';
/* Tide Ledger — procedural WebAudio: cast whoosh, bite plip, reel clicks,
   a rising tension tone, the market bell. No audio files, gesture-unlocked. */
var TL = window.TL || {};

TL.Audio = (function () {
  var ctx = null, master = null, tensionOsc = null, tensionGain = null;
  var muted = false;
  try { muted = localStorage.getItem('tide-ledger-muted') === '1'; } catch (e) { muted = false; }

  function unlock() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.5;
      var comp = ctx.createDynamicsCompressor();
      master.connect(comp); comp.connect(ctx.destination);
      tensionOsc = ctx.createOscillator();
      tensionGain = ctx.createGain();
      tensionOsc.type = 'sine'; tensionOsc.frequency.value = 90;
      tensionGain.gain.value = 0;
      tensionOsc.connect(tensionGain); tensionGain.connect(master);
      tensionOsc.start();
    } catch (e) { ctx = null; }
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (!ctx || muted) return;
    var t = ctx.currentTime;
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol || 0.2, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.02);
  }

  function noise(dur, vol, low) {
    if (!ctx || muted) return;
    var t = ctx.currentTime;
    var len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = ctx.createBufferSource(); src.buffer = buf;
    var f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = low || 900;
    var g = ctx.createGain(); g.gain.value = vol || 0.25;
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t);
  }

  return {
    unlock: unlock,
    isMuted: function () { return muted; },
    toggleMute: function () {
      muted = !muted;
      try { localStorage.setItem('tide-ledger-muted', muted ? '1' : '0'); } catch (e) {}
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    cast: function () { noise(0.35, 0.18, 1400); },
    splash: function () { noise(0.28, 0.3, 700); },
    nibble: function () { tone(520, 0.09, 'sine', 0.12, 380); },
    bite: function () { tone(880, 0.16, 'square', 0.14, 1320); noise(0.15, 0.2, 900); },
    hook: function () { tone(300, 0.2, 'triangle', 0.3, 640); },
    reelClick: function () { tone(1500, 0.03, 'square', 0.05); },
    jump: function () { noise(0.4, 0.32, 600); tone(240, 0.3, 'sine', 0.15, 120); },
    snap: function () { tone(1600, 0.25, 'sawtooth', 0.2, 200); },
    catchFish: function (rare) {
      tone(523, 0.18, 'triangle', 0.25);
      setTimeout(function () { tone(659, 0.18, 'triangle', 0.25); }, 110);
      setTimeout(function () { tone(rare ? 1046 : 784, 0.3, 'triangle', 0.28); }, 220);
    },
    coin: function () { tone(1568, 0.12, 'square', 0.1, 2093); },
    bell: function () { tone(740, 1.4, 'sine', 0.35, 735); tone(1108, 1.0, 'sine', 0.15, 1100); },
    setTension: function (level, active) {
      if (!ctx || !tensionOsc) return;
      tensionOsc.frequency.value = 80 + level * 2.4;
      tensionGain.gain.value = active && !muted ? 0.015 + level * 0.0006 : 0;
    }
  };
})();

window.TL = TL;
