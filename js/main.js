(function (PR) {
  'use strict';

  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  var stage = document.getElementById('stage');
  var overlay = document.getElementById('overlay');
  var panels = {
    menu: document.getElementById('menuPanel'),
    over: document.getElementById('overPanel'),
    pause: document.getElementById('pausePanel')
  };
  var muteBtn = document.getElementById('muteBtn');
  var fullscreenBtn = document.getElementById('fullscreenBtn');
  var pauseBtn = document.getElementById('pauseBtn');
  var slideBtn = document.getElementById('slideBtn');

  var LOGICAL_W = 176;
  var PLAYER_X = 30;

  var state = 'MENU';
  var world = null;
  var player = null;
  var scoreFloat = 0;
  var bestScore = PR.storage.getBest();
  var lastTime = 0;
  var slideHold = false;
  var pointer = null;
  var touchDevice = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;

  ctx.imageSmoothingEnabled = false;

  function pad(n, len) {
    var s = String(Math.floor(n));
    while (s.length < len) s = '0' + s;
    return s;
  }

  function resize() {
    var vw = window.innerWidth;
    var vh = window.innerHeight;
    var portrait = vw / vh < 0.85;
    LOGICAL_W = portrait ? 176 : 320;
    PLAYER_X = portrait ? 30 : 52;
    var h = Math.round(LOGICAL_W * vh / vw);
    h = Math.max(180, Math.min(460, h));
    var groundOffset = Math.max(56, Math.min(120, Math.round(h * 0.30)));
    var scale = Math.min(vw / LOGICAL_W, vh / h);
    canvas.width = LOGICAL_W;
    canvas.height = h;
    canvas.style.width = Math.floor(LOGICAL_W * scale) + 'px';
    canvas.style.height = Math.floor(h * scale) + 'px';
    ctx.imageSmoothingEnabled = false;

    var groundY = h - groundOffset;
    if (world) {
      world.setSize(LOGICAL_W, h, groundY);
      if (player) {
        player.x = PLAYER_X;
        if (player.onGround || player.y > groundY) {
          player.y = groundY;
          player.vy = 0;
          player.onGround = true;
          player.falling = false;
        }
      }
    } else {
      world = new PR.World(LOGICAL_W, h, groundY);
      player = new PR.Player(PLAYER_X, groundY);
    }
  }

  function syncMute() {
    var m = PR.audio.isMuted();
    muteBtn.textContent = m ? '✕' : '♪';
    muteBtn.classList.toggle('muted', m);
    muteBtn.setAttribute('aria-pressed', m ? 'true' : 'false');
  }

  function isFullscreen() {
    return document.fullscreenElement === stage || document.webkitFullscreenElement === stage;
  }

  function syncFullscreen() {
    var active = isFullscreen();
    fullscreenBtn.textContent = active ? '×' : '⛶';
    fullscreenBtn.setAttribute('aria-label', active ? 'Keluar dari layar penuh' : 'Aktifkan layar penuh');
    fullscreenBtn.setAttribute('title', active ? 'Keluar dari layar penuh' : 'Layar penuh');
    resize();
  }

  function toggleFullscreen() {
    var request = stage.requestFullscreen || stage.webkitRequestFullscreen;
    var exit = document.exitFullscreen || document.webkitExitFullscreen;
    var result;

    try {
      if (isFullscreen()) {
        if (exit) result = exit.call(document);
      } else if (request) {
        result = request.call(stage);
      }
    } catch (e) {
      // Fullscreen bisa ditolak browser; game tetap dapat dimainkan normal.
    }

    if (result && typeof result.catch === 'function') result.catch(function () {});
    syncFullscreen();
  }

  function showPanel(name) {
    overlay.classList.toggle('hidden', !name);
    for (var k in panels) panels[k].classList.toggle('hidden', k !== name);
    document.body.classList.toggle('playing', state === 'PLAYING');
    if (touchDevice) document.body.classList.add('touch');
  }

  function currentScore() {
    return Math.floor(scoreFloat);
  }

  function startGame() {
    PR.audio.unlock();
    PR.audio.start();
    world.reset();
    player = new PR.Player(PLAYER_X, world.groundY);
    scoreFloat = 0;
    slideHold = false;
    state = 'PLAYING';
    showPanel(null);
  }

  function gameOver() {
    state = 'GAMEOVER';
    slideHold = false;
    world.shake = 1;
    PR.audio.hit();
    var final = currentScore();
    var isRecord = final > bestScore;
    if (isRecord) {
      bestScore = final;
      PR.storage.setBest(bestScore);
    }
    document.getElementById('finalScore').textContent = pad(final, 5);
    document.getElementById('finalBest').textContent = pad(bestScore, 5);
    document.getElementById('finalCoins').textContent = pad(world.coins, 2);
    document.getElementById('newRecord').classList.toggle('hidden', !isRecord);
    showPanel('over');
  }

  function pauseGame() {
    if (state !== 'PLAYING') return;
    state = 'PAUSED';
    slideHold = false;
    showPanel('pause');
  }

  function resumeGame() {
    if (state !== 'PAUSED') return;
    state = 'PLAYING';
    lastTime = performance.now();
    showPanel(null);
  }

  function toMenu() {
    state = 'MENU';
    world.reset();
    player = new PR.Player(PLAYER_X, world.groundY);
    scoreFloat = 0;
    document.getElementById('menuBest').textContent = pad(bestScore, 5);
    showPanel('menu');
  }

  function update(dt) {
    if (state !== 'PLAYING') {
      world.coinAnim += dt * 5;
      // Gempa saat mati reda dalam 1 detik, lalu berhenti total
      if (state === 'GAMEOVER' && world.shake > 0) {
        world.shake = Math.max(0, world.shake - dt);
      }
      return;
    }

    if (slideHold && player.onGround) player.slideTimer = Math.max(player.slideTimer, 0.08);

    var overPit = world.overPit(player.x + player.w() / 2);
    var wasOnGround = player.onGround;
    player.update(dt, world.groundY, overPit, world.speed);
    if (!wasOnGround && player.onGround) {
      world.burst(player.x + 6, player.y, '#e8c08a', 5, 48);
    }

    var mult = world.powerups.double > 0 ? 2 : 1;
    var events = world.update(dt, player);
    scoreFloat += (world.speed * dt / world.scaleK / 10) * mult;
    world.coins += events.coins;
    scoreFloat += events.coins * 5 * mult;
    if (events.coins) PR.audio.coin();

    events.powerups.forEach(function (kind) {
      PR.audio.powerup();
      if (kind === 'shield') world.powerups.shield = true;
      if (kind === 'magnet') world.powerups.magnet = 5;
      if (kind === 'double') world.powerups.double = 6;
    });

    if (events.hit) {
      if (world.powerups.shield) {
        world.powerups.shield = false;
        player.invincible = 1.1;
        world.shake = 0.35;
        PR.audio.shieldBreak();
        world.burst(player.x + 8, player.y - 10, '#4fb8ff', 6, 65);
        if (events.hit.type === 'pit') {
          player.y = world.groundY;
          player.vy = -160;
          player.onGround = false;
          player.falling = false;
        } else {
          events.hit.broken = true;
          world.burst(events.hit.x + 6, events.hit.y + 4, '#e8443f', 6, 65);
        }
      } else {
        gameOver();
      }
    }
  }

  function drawHUD() {
    var score = pad(currentScore(), 5);
    PR.drawText(ctx, 'SCORE ' + score, 8, 8, 1, '#fff4dc', '#0e0a16');
    PR.drawText(ctx, 'BEST ' + pad(Math.max(bestScore, currentScore()), 5), 8, 19, 1, '#f0c98a', '#0e0a16');

    var coinX = LOGICAL_W - 72;
    ctx.drawImage(PR.sprites.coin[Math.floor(world.coinAnim) % 4], coinX, 7);
    PR.drawText(ctx, 'X' + pad(world.coins, 2), coinX + 11, 9, 1, '#ffd24a', '#0e0a16');

    // Indikator power-up
    var py = 32;
    if (world.powerups.shield) {
      ctx.drawImage(PR.sprites.shield, 8, py);
      PR.drawText(ctx, 'SHIELD', 22, py + 2, 1, '#9ee0ff', '#0e0a16');
      py += 13;
    }
    if (world.powerups.magnet > 0) {
      ctx.drawImage(PR.sprites.magnet, 8, py);
      ctx.fillStyle = '#0e0a16';
      ctx.fillRect(22, py + 3, 34, 4);
      ctx.fillStyle = '#e8443f';
      ctx.fillRect(22, py + 3, Math.ceil(34 * world.powerups.magnet / 5), 4);
      py += 13;
    }
    if (world.powerups.double > 0) {
      ctx.drawImage(PR.sprites.double, 8, py);
      ctx.fillStyle = '#0e0a16';
      ctx.fillRect(22, py + 3, 34, 4);
      ctx.fillStyle = '#ffd24a';
      ctx.fillRect(22, py + 3, Math.ceil(34 * world.powerups.double / 6), 4);
    }
  }

  function render() {
    ctx.save();
    // Gempa halus: maksimal 1 px logis, frekuensinya reda bersama shake
    if (world.shake > 0.02 && Math.random() < Math.min(1, world.shake * 1.2)) {
      ctx.translate(Math.round((Math.random() - 0.5) * 2), Math.round((Math.random() - 0.5) * 2));
    }
    world.drawBackground(ctx);
    world.drawGround(ctx);
    world.drawEntities(ctx);
    if (state !== 'MENU') player.draw(ctx, world.groundY);
    ctx.restore();
    if (state === 'PLAYING' || state === 'PAUSED') drawHUD();
  }

  function frame(now) {
    var dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 0;
    lastTime = now;
    update(dt);
    render();
    requestAnimationFrame(frame);
  }

  // --- Input ---
  function isUI(target) {
    return !!(target && target.closest && target.closest('button, .panel'));
  }

  function onDown(e) {
    PR.audio.unlock();
    if (state !== 'PLAYING') return;
    if (isUI(e.target)) return;
    pointer = { id: e.pointerId !== undefined ? e.pointerId : 0, y: e.clientY, t: performance.now(), swiped: false };
    player.requestJump();
  }

  function onMove(e) {
    if (!pointer || state !== 'PLAYING') return;
    if (e.pointerId !== undefined && e.pointerId !== pointer.id) return;
    var dy = e.clientY - pointer.y;
    if (!pointer.swiped && dy > 22 && performance.now() - pointer.t < 320) {
      pointer.swiped = true;
      player.requestSlide();
    }
  }

  function onUp(e) {
    if (pointer && (e.pointerId === undefined || e.pointerId === pointer.id)) pointer = null;
  }

  if (window.PointerEvent) {
    stage.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  } else {
    stage.addEventListener('touchstart', function (e) {
      if (e.touches.length) onDown({ target: e.target, clientY: e.touches[0].clientY });
    }, { passive: true });
    window.addEventListener('touchmove', function (e) {
      if (e.touches.length) onMove({ clientY: e.touches[0].clientY });
    }, { passive: true });
    window.addEventListener('touchend', onUp);
  }

  slideBtn.addEventListener('pointerdown', function (e) {
    e.stopPropagation();
    e.preventDefault();
    PR.audio.unlock();
    if (state !== 'PLAYING') return;
    slideHold = true;
    player.requestSlide();
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) {
    slideBtn.addEventListener(ev, function () { slideHold = false; });
  });

  muteBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    PR.audio.unlock();
    PR.audio.toggleMute();
    syncMute();
  });

  pauseBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    e.preventDefault();
    pauseGame();
  });

  fullscreenBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    e.preventDefault();
    toggleFullscreen();
  });

  document.getElementById('playBtn').addEventListener('click', startGame);
  document.getElementById('retryBtn').addEventListener('click', startGame);
  document.getElementById('resumeBtn').addEventListener('click', resumeGame);
  document.getElementById('overMenuBtn').addEventListener('click', toMenu);
  document.getElementById('pauseMenuBtn').addEventListener('click', toMenu);

  window.addEventListener('keydown', function (e) {
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
      e.preventDefault();
      if (state === 'PLAYING') player.requestJump();
      else if (state === 'MENU' || state === 'GAMEOVER') startGame();
      else if (state === 'PAUSED') resumeGame();
    } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
      e.preventDefault();
      if (state === 'PLAYING') player.requestSlide();
    } else if (e.code === 'KeyP' || e.code === 'Escape') {
      e.preventDefault();
      if (state === 'PLAYING') pauseGame();
      else if (state === 'PAUSED') resumeGame();
    } else if (e.code === 'Enter') {
      if (state === 'MENU' || state === 'GAMEOVER') startGame();
      else if (state === 'PAUSED') resumeGame();
    } else if (e.code === 'KeyM') {
      PR.audio.unlock();
      PR.audio.toggleMute();
      syncMute();
    }
  });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden && state === 'PLAYING') pauseGame();
  });
  window.addEventListener('blur', function () {
    if (state === 'PLAYING') pauseGame();
  });
  window.addEventListener('resize', resize);
  document.addEventListener('fullscreenchange', syncFullscreen);
  document.addEventListener('webkitfullscreenchange', syncFullscreen);

  // --- Init ---
  resize();
  syncMute();
  syncFullscreen();
  document.getElementById('menuBest').textContent = pad(bestScore, 5);
  showPanel('menu');
  requestAnimationFrame(frame);
})(window.PR = window.PR || {});
