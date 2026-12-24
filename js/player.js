(function (PR) {
  'use strict';

  var GRAVITY = 640;
  var JUMP_V = -228;
  var DOUBLE_JUMP_V = -204;
  var FAST_FALL_V = 280;
  var COYOTE = 0.09;
  var BUFFER = 0.12;
  var SLIDE_TIME = 0.55;

  function Player(x, groundY) {
    this.x = x;
    this.y = groundY; // posisi kaki
    this.vy = 0;
    this.onGround = true;
    this.jumps = 0;
    this.coyote = COYOTE;
    this.buffer = 0;
    this.slideTimer = 0;
    this.invincible = 0;
    this.anim = 0;
    this.dead = false;
    this.falling = false;
  }

  Player.prototype.standW = 16;
  Player.prototype.standH = 18;
  Player.prototype.slideW = 18;
  Player.prototype.slideH = 8;

  Player.prototype.isSliding = function () {
    return this.slideTimer > 0 && this.onGround;
  };

  Player.prototype.w = function () {
    return this.isSliding() ? this.slideW : this.standW;
  };

  Player.prototype.h = function () {
    return this.isSliding() ? this.slideH : this.standH;
  };

  Player.prototype.rect = function () {
    var w = this.w();
    var h = this.h();
    return {
      x: this.x + 3,
      y: this.y - h + 2,
      w: w - 6,
      h: h - 3
    };
  };

  Player.prototype.requestJump = function () {
    this.buffer = BUFFER;
  };

  Player.prototype.requestSlide = function () {
    if (this.onGround) {
      this.slideTimer = SLIDE_TIME;
      PR.audio.slide();
    } else {
      this.vy = Math.max(this.vy, FAST_FALL_V);
      this.buffer = 0;
    }
  };

  Player.prototype.update = function (dt, groundY, overPit, speed) {
    if (this.dead) return;

    this.anim += dt * (this.onGround ? Math.max(8, speed * 0.12) : 4);
    if (this.buffer > 0) this.buffer -= dt;
    if (this.invincible > 0) this.invincible -= dt;
    if (this.slideTimer > 0) this.slideTimer -= dt;
    if (this.onGround) this.coyote = COYOTE;
    else this.coyote = Math.max(0, this.coyote - dt);

    if (this.buffer > 0 && (this.onGround || this.coyote > 0 || this.jumps < 2)) {
      var isDouble = !this.onGround && this.coyote <= 0 && this.jumps >= 1;
      this.vy = isDouble ? DOUBLE_JUMP_V : JUMP_V;
      this.onGround = false;
      this.coyote = 0;
      this.jumps = isDouble ? 2 : 1;
      this.buffer = 0;
      this.slideTimer = 0;
      if (isDouble) PR.audio.doubleJump();
      else PR.audio.jump();
    }

    this.vy += GRAVITY * dt;
    this.y += this.vy * dt;

    if (this.onGround && overPit) {
      this.onGround = false;
      this.jumps = Math.max(this.jumps, 1);
    }

    if (this.y >= groundY && !overPit && this.vy >= 0) {
      this.y = groundY;
      this.vy = 0;
      this.onGround = true;
      this.jumps = 0;
      this.falling = false;
    } else if (this.y > groundY + 3) {
      this.onGround = false;
      this.falling = true;
    }
  };

  Player.prototype.draw = function (ctx, groundY) {
    if (this.invincible > 0 && Math.floor(this.invincible * 18) % 2 === 0) return;

    var S = PR.sprites;
    var sprite;
    if (this.isSliding()) {
      sprite = S.heroSlide;
    } else if (this.falling) {
      sprite = S.heroFall;
    } else if (!this.onGround) {
      sprite = this.vy < 0 ? S.heroJump : S.heroFall;
    } else {
      sprite = S.heroRun[Math.floor(this.anim) % S.heroRun.length];
    }
    var x = Math.round(this.x - 2);
    var y = Math.round(this.y - sprite.height);
    ctx.drawImage(sprite, x, y);

    if (this.invincible > 0) {
      ctx.strokeStyle = '#4fb8ff';
      ctx.lineWidth = 1;
      ctx.strokeRect(x - 1, y - 1, sprite.width + 2, sprite.height + 2);
    }
  };

  PR.Player = Player;
})(window.PR = window.PR || {});
