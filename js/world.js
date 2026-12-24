(function (PR) {
  'use strict';

  var PALETTES = [
    {
      sky: ['#3b2452', '#6b3561', '#b9505b', '#e88355', '#f8bd6b'],
      sun: '#ffe08a',
      far: '#5c3459',
      mid: '#8c4455',
      near: '#5a2d40',
      soilTop: '#e6a15c',
      soilMid: '#b96a48',
      soilDeep: '#6b3a39'
    },
    {
      sky: ['#182847', '#28456a', '#3d6c8c', '#6d9fa8', '#bbd3ba'],
      sun: '#fff3c4',
      far: '#344d6b',
      mid: '#486b78',
      near: '#37535c',
      soilTop: '#d6b474',
      soilMid: '#a67d55',
      soilDeep: '#5c463b'
    },
    {
      sky: ['#121329', '#241d40', '#432c54', '#7a4158', '#c06a5c'],
      sun: '#ffd6a0',
      far: '#332548',
      mid: '#52314f',
      near: '#34213c',
      soilTop: '#c98a63',
      soilMid: '#965748',
      soilDeep: '#4d2e36'
    }
  ];

  var REF_W = 224;
  var BASE_SPEED = 82;   // kecepatan virtual awal
  var MAX_EXTRA = 125;   // tambahan kecepatan maksimum
  var RAMP = 0.024;      // akselerasi terasa lebih cepat, cap tercapai lebih awal
  var COIN_BASE_SPEED = 72; // acuan formasi koin yang sebelumnya terasa pas
  var COIN_MAX_SPEED = 150;
  var GAP_MIN = 105;     // jarak minimum antar grup rintangan (virtual)
  var GAP_FACTOR = 1.0;  // jarak ikut kecepatan
  var GAP_RANDOM = 60;

  function hexToRgb(h) {
    return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  }

  function lerpColor(a, b, t) {
    var ca = hexToRgb(a), cb = hexToRgb(b);
    var r = Math.round(ca[0] + (cb[0] - ca[0]) * t);
    var g = Math.round(ca[1] + (cb[1] - ca[1]) * t);
    var bl = Math.round(ca[2] + (cb[2] - ca[2]) * t);
    return 'rgb(' + r + ',' + g + ',' + bl + ')';
  }

  function rand(a, b) { return a + Math.random() * (b - a); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  function World(w, h, groundY) {
    this.scaleK = w / REF_W;
    this.w = w;
    this.h = h;
    this.groundY = groundY;
    this.reset();
  }

  World.prototype.setSize = function (w, h, groundY) {
    this.scaleK = w / REF_W;
    this.w = w;
    this.h = h;
    this.groundY = groundY;
  };

  // Kecepatan "virtual": dipakai untuk tempo, jarak spawn, dan skor
  World.prototype.virtualSpeed = function () {
    return BASE_SPEED + Math.min(MAX_EXTRA, this.distance * RAMP);
  };

  World.prototype.reset = function () {
    this.scroll = 0;
    this.distance = 0;
    this.speed = BASE_SPEED * this.scaleK;
    this.coins = 0;
    this.obstacles = [];
    this.items = [];
    this.particles = [];
    this.clouds = [];
    this.nextSpawnX = this.w + 45;
    this.lastPowerupDistance = -9999;
    this.shake = 0;
    this.coinAnim = 0;
    this.dustTimer = 0;
    this.powerups = { shield: false, magnet: 0, double: 0 };
    for (var i = 0; i < 9; i++) {
      this.clouds.push({
        x: rand(0, this.w + 100),
        y: rand(12, Math.max(24, this.groundY * 0.62)),
        w: Math.floor(rand(18, this.w * 0.22)),
        v: rand(5, 11)
      });
    }
  };

  World.prototype.palette = function () {
    var t = this.distance / 4200;
    var i = Math.floor(t) % PALETTES.length;
    var j = (i + 1) % PALETTES.length;
    var f = t - Math.floor(t);
    var blend = f < 0.75 ? 0 : (f - 0.75) / 0.25;
    var A = PALETTES[i], B = PALETTES[j];
    var out = {};
    for (var k in A) {
      if (A[k] instanceof Array) {
        out[k] = A[k].map(function (c, idx) { return lerpColor(c, B[k][idx], blend); });
      } else {
        out[k] = lerpColor(A[k], B[k], blend);
      }
    }
    return out;
  };

  World.prototype.addParticle = function (x, y, vx, vy, color, life, size) {
    if (this.particles.length > 90) return;
    this.particles.push({ x: x, y: y, vx: vx, vy: vy, color: color, life: life, max: life, size: size || 1 });
  };

  World.prototype.burst = function (x, y, color, count, power) {
    for (var i = 0; i < count; i++) {
      var a = rand(-Math.PI, 0);
      var s = rand(power * 0.4, power);
      this.addParticle(x, y, Math.cos(a) * s, Math.sin(a) * s - 20, color, rand(0.25, 0.6), Math.random() < 0.3 ? 2 : 1);
    }
  };

  World.prototype.addCoin = function (centerX, centerY) {
    this.items.push({
      kind: 'coin',
      x: Math.round(centerX - 4),
      y: Math.round(centerY - 4),
      w: 8,
      h: 8,
      taken: false
    });
  };

  // Busur koin mengikuti lintasan lompat: dasar terambil saat lari,
  // puncak terambil di titik tertinggi lompatan.
  World.prototype.spawnArc = function (centerX, count, span, peak, replaceMiddle) {
    for (var i = 0; i < count; i++) {
      var t = count > 1 ? i / (count - 1) : 0.5;
      var cx = centerX - span / 2 + t * span;
      var cy = this.groundY - 15 - Math.sin(t * Math.PI) * peak;
      if (replaceMiddle && count % 2 === 1 && i === (count - 1) / 2) {
        this.spawnPowerup(cx, cy, true);
      } else {
        this.addCoin(cx, cy);
      }
    }
  };

  World.prototype.spawnRow = function (centerX, count, spacing, offsetY) {
    var start = centerX - (count - 1) * spacing / 2;
    var cy = this.groundY - (offsetY || 13);
    for (var i = 0; i < count; i++) this.addCoin(start + i * spacing, cy);
  };

  World.prototype.spawnPowerup = function (centerX, centerY, fixedKind) {
    var r = Math.random();
    var kind = fixedKind || (r < 0.4 ? 'shield' : (r < 0.7 ? 'magnet' : 'double'));
    this.items.push({
      kind: kind,
      x: Math.round(centerX - 6),
      y: Math.round(centerY - 5),
      w: 12,
      h: 10,
      taken: false
    });
    this.lastPowerupDistance = this.distance;
  };

  World.prototype.canSpawnPowerup = function () {
    return this.distance - this.lastPowerupDistance >= 850;
  };

  World.prototype.addObstacle = function (type, x, width) {
    var gY = this.groundY;
    var data = {
      cactusTall: { w: 12, h: 18, sprite: PR.sprites.cactusTall, y: gY - 18 },
      cactusShort: { w: 10, h: 14, sprite: PR.sprites.cactusShort, y: gY - 14 },
      rock: { w: 14, h: 9, sprite: PR.sprites.rock, y: gY - 9 },
      sign: { w: 12, h: 12, sprite: PR.sprites.sign, y: gY - 12 },
      birdLow: { w: 16, h: 8, sprite: PR.sprites.birdDown, y: gY - 9 },
      birdHigh: { w: 16, h: 8, sprite: PR.sprites.birdDown, y: gY - 20 },
      pit: { w: 30, h: 20, sprite: null, y: gY }
    }[type];
    var o = {
      type: type,
      x: x,
      y: data.y,
      w: width || data.w,
      h: data.h,
      sprite: data.sprite,
      broken: false
    };
    this.obstacles.push(o);
    return o;
  };

  World.prototype.spawnGroup = function () {
    var x = this.nextSpawnX;
    var vs = this.virtualSpeed();
    // Kecepatan game naik, tapi rentang formasi koin tetap memakai tuning lama.
    var coinSpeed = COIN_BASE_SPEED + ((vs - BASE_SPEED) / MAX_EXTRA) * (COIN_MAX_SPEED - COIN_BASE_SPEED);
    var stretch = coinSpeed / COIN_BASE_SPEED;
    var gap = (Math.max(GAP_MIN, vs * GAP_FACTOR) + rand(0, GAP_RANDOM)) * this.scaleK;
    var roll = Math.random();
    var groupW = 30;
    var arcCount = coinSpeed > 150 ? 5 : 3;
    var rowSpacing = Math.round(10 * stretch);

    if (roll < 0.12 && vs > 115) {
      // Lubang + busur koin yang ujungnya berada di luar lubang
      var pitW = Math.round(Math.min(38, 24 + vs * 0.06) * this.scaleK);
      var pit = this.addObstacle('pit', x, pitW);
      groupW = pit.w;
      this.spawnArc(x + pit.w / 2, coinSpeed > 150 ? 7 : 5, pit.w + Math.round(28 * stretch), 24, false);
    } else if (roll < 0.28) {
      // Burung rendah (lompat) + busur koin di atasnya
      this.addObstacle('birdLow', x);
      this.spawnArc(x + 8, arcCount, Math.round(40 * stretch), 26, false);
    } else if (roll < 0.44) {
      // Burung tinggi (slide) + koin rendah tepat di bawahnya
      this.addObstacle('birdHigh', x);
      groupW = 16;
      this.spawnRow(x + 8, coinSpeed > 150 ? 5 : 3, rowSpacing, 7);
    } else if (roll < 0.56 && coinSpeed > 140) {
      // Dua kaktus berdekatan + busur di antaranya
      var step = Math.round(26 * this.scaleK);
      this.addObstacle('cactusShort', x);
      this.addObstacle('cactusShort', x + step);
      groupW = step + 10;
      this.spawnArc(x + step / 2 + 5, arcCount,
        Math.round((step + 24) * (1 + (stretch - 1) * 0.35)), 24, false);
    } else if (roll < 0.68) {
      // Baris koin datar di sela rintangan
      var rowCount = coinSpeed > 150 ? 7 : 5;
      var rowW = (rowCount - 1) * rowSpacing;
      this.spawnRow(x + rowW / 2 + 6, rowCount, rowSpacing, 13);
      groupW = rowW + 12;
    } else {
      // Rintangan darat + busur koin di atasnya (jarang: tengah jadi power-up)
      var types = ['cactusTall', 'cactusShort', 'rock', 'sign'];
      var type = pick(types);
      this.addObstacle(type, x);
      groupW = type === 'rock' ? 14 : 12;
      var arcPU = this.canSpawnPowerup() && Math.random() < 0.14;
      this.spawnArc(x + groupW / 2, arcCount, Math.round(36 * stretch), 24, arcPU);
    }

    // Power-up di ketinggian lari, di sela grup rintangan (jarang)
    if (this.canSpawnPowerup() && Math.random() < 0.08) {
      this.spawnPowerup(x + groupW + gap * 0.45, this.groundY - 13);
    }
    this.nextSpawnX = x + groupW + gap;
  };

  World.prototype.overPit = function (x) {
    for (var i = 0; i < this.obstacles.length; i++) {
      var o = this.obstacles[i];
      if (o.type === 'pit' && x >= o.x + 2 && x <= o.x + o.w - 2) return true;
    }
    return false;
  };

  function overlaps(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  World.prototype.update = function (dt, player) {
    this.coinAnim += dt * 9;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 2.5);

    this.speed = this.virtualSpeed() * this.scaleK;
    var dx = this.speed * dt;
    this.scroll += dx;
    this.distance += dx / this.scaleK;

    for (var c = 0; c < this.clouds.length; c++) {
      var cl = this.clouds[c];
      cl.x -= cl.v * dt;
      if (cl.x + cl.w < -10) {
        cl.x = this.w + rand(10, 60);
        cl.y = rand(12, Math.max(24, this.groundY * 0.62));
      }
    }

    var events = { coins: 0, powerups: [], hit: null };

    if (this.powerups.magnet > 0) this.powerups.magnet = Math.max(0, this.powerups.magnet - dt);
    if (this.powerups.double > 0) this.powerups.double = Math.max(0, this.powerups.double - dt);

    var pRect = player.rect();
    var pcx = player.x + player.w() / 2;
    var pcy = player.y - player.h() / 2;

    this.dustTimer -= dt;
    if (player.onGround && this.dustTimer <= 0) {
      this.dustTimer = 0.08;
      this.addParticle(player.x + 2, player.y, -rand(18, 40), -rand(10, 28), '#e8c08a', rand(0.18, 0.35), 1);
    }

    for (var i = 0; i < this.obstacles.length; i++) {
      var o = this.obstacles[i];
      o.x -= dx;
      if (o.type === 'pit' || o.broken) continue;
      var oRect = { x: o.x + 2, y: o.y + 2, w: o.w - 4, h: o.h - 3 };
      if (overlaps(pRect, oRect) && player.invincible <= 0) {
        events.hit = o;
        o.broken = true;
        break;
      }
    }

    for (var j = 0; j < this.items.length; j++) {
      var it = this.items[j];
      it.x -= dx;
      if (it.taken) continue;
      var icx = it.x + it.w / 2;
      var icy = it.y + it.h / 2;

      if (it.kind === 'coin' && this.powerups.magnet > 0) {
        var mdx = pcx - icx;
        var mdy = pcy - icy;
        var mdist = Math.sqrt(mdx * mdx + mdy * mdy);
        if (mdist < 70 && mdist > 1) {
          it.x += mdx / mdist * Math.min(190 * dt, mdist);
          it.y += mdy / mdist * Math.min(190 * dt, mdist);
          icx += mdx / mdist * Math.min(190 * dt, mdist);
          icy += mdy / mdist * Math.min(190 * dt, mdist);
        }
      }

      var ddx = pcx - icx;
      var ddy = pcy - icy;
      var radius = it.kind === 'coin' ? 12 : 12;
      if (ddx * ddx + ddy * ddy <= radius * radius) {
        it.taken = true;
        if (it.kind === 'coin') {
          events.coins++;
          this.burst(icx, icy, '#ffd24a', 4, 42);
        } else {
          events.powerups.push(it.kind);
          this.burst(icx, icy, '#4fb8ff', 5, 50);
        }
      }
    }

    for (var k = this.particles.length - 1; k >= 0; k--) {
      var p = this.particles[k];
      p.x += p.vx * dt - dx * 0.35;
      p.y += p.vy * dt;
      p.vy += 180 * dt;
      p.life -= dt;
      if (p.life <= 0 || p.x < -10) this.particles.splice(k, 1);
    }

    this.obstacles = this.obstacles.filter(function (o) { return o.x + o.w > -30; });
    this.items = this.items.filter(function (it) { return !it.taken && it.x + it.w > -20; });

    this.nextSpawnX -= dx;
    while (this.nextSpawnX < this.w + 60) this.spawnGroup();

    if (player.y > this.groundY + 18 && !events.hit) {
      events.hit = { type: 'pit' };
    }

    return events;
  };

  World.prototype.drawBackground = function (ctx) {
    var pal = this.palette();
    var sky = pal.sky;
    var bandH = Math.ceil(this.groundY / sky.length);

    for (var i = 0; i < sky.length; i++) {
      ctx.fillStyle = sky[i];
      ctx.fillRect(0, i * bandH, this.w, bandH + 1);
      if (i > 0) {
        ctx.fillStyle = 'rgba(255,255,255,0.05)';
        for (var d = 0; d < this.w; d += 4) {
          if (((d / 4 + i) % 2) === 0) ctx.fillRect(d, i * bandH, 2, 1);
        }
      }
    }

    var starLimit = Math.max(14, Math.floor(this.groundY * 0.42));
    for (var s = 0; s < 26; s++) {
      var stx = (s * 47 + 13) % this.w;
      var sty = (s * 31 + 9) % starLimit;
      var twinkle = Math.sin(this.coinAnim * 0.6 + s * 1.7);
      if (twinkle > -0.55) {
        ctx.fillStyle = twinkle > 0.6 ? 'rgba(255,248,220,0.75)' : 'rgba(255,240,210,0.35)';
        ctx.fillRect(stx, sty, 1, 1);
      }
    }

    var sunR = Math.round(Math.min(14, this.groundY * 0.075));
    var sx = Math.round(this.w * 0.72);
    var sy = Math.round(this.groundY - this.groundY * 0.46);
    ctx.fillStyle = pal.sun;
    for (var yy = -sunR; yy <= sunR; yy++) {
      var half = Math.floor(Math.sqrt(sunR * sunR - yy * yy));
      ctx.fillRect(sx - half, sy + yy, half * 2, 1);
    }

    for (var c = 0; c < this.clouds.length; c++) {
      var cl = this.clouds[c];
      var x = Math.round(cl.x), y = Math.round(cl.y);
      var ch = Math.max(2, Math.round(cl.w * 0.12));
      ctx.fillStyle = 'rgba(255,235,215,0.28)';
      ctx.fillRect(x + 4, y, cl.w - 8, ch);
      ctx.fillRect(x, y + ch, cl.w, ch + 1);
      ctx.fillRect(x + 3, y + ch * 2, cl.w - 6, Math.max(1, ch - 1));
    }

    this.drawRidge(ctx, pal.far, 0.12, Math.round(this.groundY * 0.30), Math.round(this.w * 0.62), this.groundY);
    this.drawRidge(ctx, pal.mid, 0.30, Math.round(this.groundY * 0.18), Math.round(this.w * 0.44), this.groundY);
    this.drawRuins(ctx, pal.near, this.groundY);
  };

  World.prototype.drawRidge = function (ctx, color, factor, amp, period, baseY) {
    ctx.fillStyle = color;
    var offset = (this.scroll * factor) % period;
    for (var x = -period; x <= this.w + period; x += period) {
      var peakX = x - offset;
      for (var py = 0; py < amp; py++) {
        var half = Math.round((py + 2) / amp * (period * 0.55));
        ctx.fillRect(Math.round(peakX - half), baseY - amp + py, half * 2, 1);
      }
      ctx.fillRect(Math.round(peakX - period / 2), baseY - 3, period, 3);
    }
  };

  World.prototype.drawRuins = function (ctx, color, baseY) {
    var scale = Math.max(0.8, this.groundY / 200);
    var period = Math.round(this.w * 0.58);
    var offset = (this.scroll * 0.55) % period;
    ctx.fillStyle = color;
    for (var x = -period; x < this.w + period; x += period) {
      var bx = Math.round(x - offset);
      var idx = Math.round((x + period * 10) / period);
      var h = Math.round((12 + ((idx * 7) % 10)) * scale);
      var bw = Math.round(12 * scale);
      ctx.fillRect(bx + Math.round(12 * scale), baseY - h, bw, h);
      ctx.fillRect(bx + Math.round(10 * scale), baseY - h, Math.round(16 * scale), Math.max(2, Math.round(2 * scale)));
      ctx.fillRect(bx + Math.round(14 * scale), baseY - h - 3, 3, 3);
      ctx.fillRect(bx + Math.round(19 * scale), baseY - h - 3, 3, 3);
      var cx = bx + Math.round(period * 0.62);
      var ch = Math.round(11 * scale);
      ctx.fillRect(cx, baseY - ch, 3, ch);
      ctx.fillRect(cx - 3, baseY - ch + 2, 3, 2);
      ctx.fillRect(cx + 3, baseY - ch + 2, 3, 2);
    }
  };

  World.prototype.drawGround = function (ctx) {
    var pal = this.palette();
    var gY = this.groundY;
    var groundH = this.h - gY;

    ctx.fillStyle = pal.soilTop;
    ctx.fillRect(0, gY, this.w, 4);
    ctx.fillStyle = pal.soilMid;
    ctx.fillRect(0, gY + 4, this.w, 8);
    ctx.fillStyle = pal.soilDeep;
    ctx.fillRect(0, gY + 12, this.w, groundH - 12);

    // Lapisan batuan
    ctx.fillStyle = 'rgba(20,12,26,0.22)';
    ctx.fillRect(0, gY + 22, this.w, 3);
    ctx.fillRect(0, gY + Math.round(groundH * 0.68), this.w, 4);
    ctx.fillStyle = 'rgba(255,220,160,0.10)';
    ctx.fillRect(0, gY + 14, this.w, 2);
    ctx.fillRect(0, gY + Math.round(groundH * 0.68) + 4, this.w, 2);

    // Tekstur tanah bergulir
    var tile = 26;
    var off = Math.floor(this.scroll) % tile;
    ctx.fillStyle = 'rgba(255,220,160,0.25)';
    for (var x = -tile; x < this.w + tile; x += tile) {
      var tx = x - off;
      ctx.fillRect(tx + 3, gY + 6, 3, 1);
      ctx.fillRect(tx + 15, gY + 9, 2, 1);
      ctx.fillRect(tx + 8, gY + 17, 4, 1);
      ctx.fillRect(tx + 20, gY + 28, 2, 1);
      ctx.fillRect(tx + 5, gY + Math.round(groundH * 0.55), 3, 1);
      ctx.fillRect(tx + 17, gY + Math.round(groundH * 0.84), 4, 1);
    }
    // Siluet rumput / kerikil di tanah
    ctx.fillStyle = 'rgba(20,12,26,0.35)';
    for (var g = -tile; g < this.w + tile; g += tile) {
      var gx = g - Math.floor(this.scroll * 0.85) % tile;
      var gy = gY + Math.round(groundH * 0.42);
      ctx.fillRect(gx + 9, gy, 1, 4);
      ctx.fillRect(gx + 8, gy + 1, 1, 1);
      ctx.fillRect(gx + 10, gy + 2, 1, 1);
      ctx.fillRect(gx + 21, gY + Math.round(groundH * 0.78), 3, 2);
    }

    // Lubang
    for (var i = 0; i < this.obstacles.length; i++) {
      var o = this.obstacles[i];
      if (o.type !== 'pit') continue;
      var px = Math.round(o.x);
      ctx.fillStyle = '#1c1124';
      ctx.fillRect(px, gY, o.w, groundH);
      ctx.fillStyle = '#0e0916';
      ctx.fillRect(px + 2, gY + 3, o.w - 4, groundH - 3);
      ctx.fillStyle = pal.soilTop;
      ctx.fillRect(px - 2, gY, 2, 3);
      ctx.fillRect(px + o.w, gY, 2, 3);
    }
  };

  World.prototype.drawEntities = function (ctx) {
    var S = PR.sprites;
    var flap = Math.floor(this.coinAnim * 0.6) % 2;

    for (var i = 0; i < this.obstacles.length; i++) {
      var o = this.obstacles[i];
      if (o.broken || o.type === 'pit') continue;
      var x = Math.round(o.x);
      if (o.type === 'birdLow' || o.type === 'birdHigh') {
        var bob = Math.round(Math.sin(this.coinAnim * 0.7 + o.x * 0.05) * 1.5);
        ctx.drawImage(flap ? S.birdUp : S.birdDown, x, Math.round(o.y) + bob);
      } else {
        ctx.drawImage(o.sprite, x, Math.round(o.y));
      }
    }

    for (var j = 0; j < this.items.length; j++) {
      var it = this.items[j];
      var ix = Math.round(it.x), iy = Math.round(it.y);
      if (it.kind === 'coin') {
        ctx.drawImage(S.coin[Math.floor(this.coinAnim) % S.coin.length], ix, iy);
      } else {
        var bob2 = Math.round(Math.sin(this.coinAnim * 0.5 + it.x) * 2);
        var icon = it.kind === 'shield' ? S.shield : (it.kind === 'magnet' ? S.magnet : S.double);
        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        ctx.fillRect(ix - 1, iy + bob2 - 1, 14, 12);
        ctx.drawImage(icon, ix, iy + bob2);
      }
    }

    for (var k = 0; k < this.particles.length; k++) {
      var p = this.particles[k];
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }
  };

  PR.World = World;
})(window.PR = window.PR || {});
