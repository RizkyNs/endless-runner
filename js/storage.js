(function (PR) {
  'use strict';

  var KEY_BEST = 'pixelrunner.best';
  var KEY_MUTED = 'pixelrunner.muted';

  function read(key, fallback) {
    try {
      var v = window.localStorage.getItem(key);
      return v === null ? fallback : v;
    } catch (e) {
      return fallback;
    }
  }

  function write(key, value) {
    try {
      window.localStorage.setItem(key, String(value));
    } catch (e) {
      /* storage bisa diblokir di mode privat */
    }
  }

  PR.storage = {
    getBest: function () {
      var n = parseInt(read(KEY_BEST, '0'), 10);
      return isFinite(n) && n > 0 ? n : 0;
    },
    setBest: function (score) {
      write(KEY_BEST, Math.floor(score));
    },
    isMuted: function () {
      return read(KEY_MUTED, '0') === '1';
    },
    setMuted: function (muted) {
      write(KEY_MUTED, muted ? '1' : '0');
    }
  };
})(window.PR = window.PR || {});
