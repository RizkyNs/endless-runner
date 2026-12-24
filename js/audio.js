(function (PR) {
  'use strict';

  var ctx = null;
  var muted = PR.storage.isMuted();
  var noiseBuffer = null;

  function ensure() {
    if (muted) return null;
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { ctx = new AC(); } catch (e) { return null; }
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(function () {});
    }
    return ctx;
  }

  function tone(freq, endFreq, dur, type, vol, delay) {
    var c = ensure();
    if (!c) return;
    var t = c.currentTime + (delay || 0);
    var osc = c.createOscillator();
    var gain = c.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, t);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + dur);
    }
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol || 0.08, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function noise(dur, vol) {
    var c = ensure();
    if (!c) return;
    if (!noiseBuffer) {
      var len = Math.floor(c.sampleRate * 0.4);
      noiseBuffer = c.createBuffer(1, len, c.sampleRate);
      var data = noiseBuffer.getChannelData(0);
      for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    var t = c.currentTime;
    var src = c.createBufferSource();
    var gain = c.createGain();
    var filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1200, t);
    filter.frequency.exponentialRampToValueAtTime(160, t + dur);
    gain.gain.setValueAtTime(vol || 0.16, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.buffer = noiseBuffer;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(c.destination);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  PR.audio = {
    unlock: function () { ensure(); },
    isMuted: function () { return muted; },
    toggleMute: function () {
      muted = !muted;
      PR.storage.setMuted(muted);
      if (!muted) PR.audio.blip();
      return muted;
    },
    jump: function () { tone(240, 520, 0.12, 'square', 0.07); },
    doubleJump: function () {
      tone(360, 660, 0.11, 'square', 0.06);
      tone(520, 880, 0.10, 'triangle', 0.05, 0.05);
    },
    slide: function () { tone(190, 90, 0.14, 'sawtooth', 0.05); },
    coin: function () {
      tone(880, 880, 0.05, 'square', 0.06);
      tone(1320, 1320, 0.09, 'square', 0.05, 0.05);
    },
    powerup: function () {
      [523, 659, 784, 1046].forEach(function (f, i) {
        tone(f, f, 0.09, 'square', 0.06, i * 0.06);
      });
    },
    shieldBreak: function () {
      noise(0.22, 0.16);
      tone(620, 180, 0.24, 'sawtooth', 0.08);
    },
    hit: function () {
      noise(0.3, 0.22);
      tone(180, 55, 0.34, 'sawtooth', 0.12);
    },
    start: function () {
      tone(392, 392, 0.08, 'square', 0.06);
      tone(523, 523, 0.08, 'square', 0.06, 0.08);
      tone(784, 784, 0.14, 'square', 0.07, 0.16);
    },
    blip: function () { tone(660, 880, 0.07, 'square', 0.05); }
  };
})(window.PR = window.PR || {});
