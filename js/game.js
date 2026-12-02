import { fireSpec, levelById } from "./levels.js";

const WIDTH = 320;
const HEIGHT = 180;
const GROUND_Y = 146;
const HERO_SCREEN_X = 54;
const HERO_W = 12;
const HERO_H = 17;
const HERO_DRAW_OFFSET_X = -3;
const HERO_DRAW_OFFSET_Y = -2;
const GRAVITY = 1300;
const JUMP_SPEED = -435;
const MAX_HEARTS = 3;

const NOZZLE_X = 160;
const NOZZLE_Y = 31;
const WATER_GRAVITY = 420;
const WATER_FLIGHT_TIME = 0.36;
const WATER_SPAWN_RATE = 72;
const WATER_DAMAGE = 1.18;
const MAX_WATER = 100;
const WATER_USE_RATE = 18;
const WATER_BOTTLE_AMOUNT = 40;
const BOTTLE_W = 9;
const BOTTLE_H = 13;
const WET_SLOW_DURATION = 1.1;
const WET_SLOW_FACTOR = 0.6;
// Large fires shrink as they lose health. They only start shrinking after
// roughly a fifth of their health is gone, so a short spray still feels
// meaningful, and they stop blocking once they are low enough to jump over.
const FIRE_SHRINK_START = 0.8;
const FIRE_SHRINK_MIN = 0.25;
// The jump clears roughly 69px. A fire only stops blocking once it is low
// enough that a well-timed jump can cross it without touching the flames.
const FIRE_JUMPABLE_HEIGHT = 51;
const FIRE_HIT_MIN_W = 16;
const FIRE_HIT_MIN_H = 12;

const THEMES = {
  meadow: {
    skyTop: "#79d4f6",
    skyBottom: "#e8fbff",
    sun: "#fff0a0",
    cloud: "#f5ffff",
    far: "#8bd1a1",
    farDark: "#66b887",
    mid: "#4f9d70",
    midDark: "#387d5c",
    trunk: "#5e4637",
    leaf: "#3d8e62",
    leafLight: "#59b675",
    haze: "#c7f2dc"
  },
  forest: {
    skyTop: "#ec8c52",
    skyBottom: "#ffe4b0",
    sun: "#ffd35c",
    cloud: "#ffe8c8",
    far: "#b96543",
    farDark: "#8e4838",
    mid: "#653f36",
    midDark: "#472d2d",
    trunk: "#4c3029",
    leaf: "#68402f",
    leafLight: "#92523a",
    haze: "#f6bd83"
  },
  factory: {
    skyTop: "#985f65",
    skyBottom: "#efb593",
    sun: "#ffd17a",
    cloud: "#e4b7a8",
    far: "#665265",
    farDark: "#463d52",
    mid: "#332f43",
    midDark: "#242534",
    trunk: "#3d3548",
    leaf: "#3c4551",
    leafLight: "#536170",
    haze: "#d38c78"
  },
  village: {
    skyTop: "#e66f67",
    skyBottom: "#ffd6a0",
    sun: "#ffd66e",
    cloud: "#ffe2be",
    far: "#b86157",
    farDark: "#88454b",
    mid: "#573b4a",
    midDark: "#3a2c3b",
    trunk: "#49313a",
    leaf: "#5a3b42",
    leafLight: "#784b49",
    haze: "#f1a17e"
  },
  night: {
    skyTop: "#090f2b",
    skyBottom: "#43284e",
    sun: "#f5eac3",
    cloud: "#2f2d53",
    far: "#1d2945",
    farDark: "#131d34",
    mid: "#111b2e",
    midDark: "#0a1221",
    trunk: "#1b2232",
    leaf: "#172a33",
    leafLight: "#24434a",
    haze: "#4a3156"
  }
};

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function hash(value) {
  const x = Math.sin(value * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function hexToRgb(hex) {
  const clean = hex.replace("#", "");
  const number = parseInt(clean, 16);
  return {
    r: (number >> 16) & 255,
    g: (number >> 8) & 255,
    b: number & 255
  };
}

function mixHex(a, b, t) {
  const aa = hexToRgb(a);
  const bb = hexToRgb(b);
  const r = Math.round(aa.r + (bb.r - aa.r) * t);
  const g = Math.round(aa.g + (bb.g - aa.g) * t);
  const bl = Math.round(aa.b + (bb.b - aa.b) * t);
  return `rgb(${r}, ${g}, ${bl})`;
}

function randBetween(min, max) {
  return min + Math.random() * (max - min);
}

function formatTime(seconds) {
  const safe = Math.max(0, Math.floor(seconds));
  return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, "0")}`;
}

function makeRng(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

function generateDecor(level) {
  const rng = makeRng(level.id * 1729 + 73);
  const fires = level.fires.map((fire) => fire.x);
  const bottles = (level.bottles || []).map((bottle) => bottle.x);
  const decor = [];
  const kindsByTheme = {
    meadow: ["bushSmall", "bushBig", "plant", "plantAlt", "rock", "fence"],
    forest: ["bushBig", "bushWide", "bushDark", "rock", "plant", "plantAlt"],
    factory: ["crate", "barrel", "pipe", "tankGreen", "tankBlue", "barrierOrange"],
    village: ["fence", "bushSmall", "crate", "plant", "barrierWood", "rock"],
    night: ["bushDark", "plant", "rock", "bushSmall", "fence"]
  };
  const kinds = kindsByTheme[level.theme] || kindsByTheme.meadow;
  let x = 120 + rng() * 70;

  while (x < level.length - 90) {
    const nearFire = fires.some((fireX) => Math.abs(fireX - x) < 48);
    const nearBottle = bottles.some((bottleX) => Math.abs(bottleX - x) < 42);
    if (!nearFire && !nearBottle && rng() > 0.22) {
      const kind = kinds[Math.floor(rng() * kinds.length)];
      decor.push({
        x: Math.round(x),
        kind,
        variant: Math.floor(rng() * 3),
        scale: kind === "bushBig" || kind === "bushWide" ? 1 : 1
      });
    }
    x += 62 + rng() * 118;
  }

  return decor;
}

export class Game {
  constructor(canvas, assets, audio, callbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d", { alpha: false });
    this.ctx.imageSmoothingEnabled = false;
    this.assets = assets;
    this.audio = audio;
    this.callbacks = callbacks;

    this.state = "idle";
    this.level = null;
    this.hero = {
      x: 0,
      y: GROUND_Y - HERO_H,
      vy: 0,
      grounded: true
    };
    this.fires = [];
    this.decor = [];
    this.bottles = [];
    this.droplets = [];
    this.particles = [];
    this.camera = -HERO_SCREEN_X;
    this.animTime = 0;
    this.elapsed = 0;
    this.hearts = MAX_HEARTS;
    this.iFrames = 0;
    this.jumpBuffer = 0;
    this.coyote = 0;
    this.shake = 0;
    this.hitFlash = 0;
    this.deathTimer = 0;
    this.extinguished = 0;
    this.water = MAX_WATER;
    this.maxWater = MAX_WATER;
    this.wetTimer = 0;
    this.wetSoundCooldown = 0;
    this.emptyNotified = false;
    this.spray = {
      active: false,
      requested: false,
      targetX: NOZZLE_X,
      displayX: NOZZLE_X,
      spawnAccumulator: 0
    };
    this.hudSignature = "";
    this.lastFrame = performance.now();
    this.loop = this.loop.bind(this);
    requestAnimationFrame(this.loop);
  }

  acceptsInput() {
    return this.state === "playing";
  }

  loadLevel(levelId) {
    const level = levelById(levelId);
    this.level = level;
    this.hero = {
      x: 0,
      y: GROUND_Y - HERO_H,
      vy: 0,
      grounded: true
    };
    this.fires = level.fires.map((fire) => ({
      ...fireSpec(fire, level),
      out: false,
      wetTimer: 0,
      flashTimer: 0,
      smokeTimer: Math.random() * 0.35,
      outTimer: 0
    }));
    this.decor = generateDecor(level);
    this.bottles = (level.bottles || []).map((bottle, index) => ({
      ...bottle,
      index,
      collected: false,
      bobPhase: index * 1.37
    }));
    this.droplets = [];
    this.particles = [];
    this.camera = this.hero.x - HERO_SCREEN_X;
    this.elapsed = 0;
    this.hearts = MAX_HEARTS;
    this.iFrames = 0;
    this.jumpBuffer = 0;
    this.coyote = 0;
    this.shake = 0;
    this.hitFlash = 0;
    this.deathTimer = 0;
    this.extinguished = 0;
    this.water = MAX_WATER;
    this.maxWater = MAX_WATER;
    this.wetTimer = 0;
    this.wetSoundCooldown = 0;
    this.emptyNotified = false;
    this.spray.active = false;
    this.spray.requested = false;
    this.spray.targetX = NOZZLE_X;
    this.spray.displayX = NOZZLE_X;
    this.spray.spawnAccumulator = 0;
    this.state = "ready";
    this.audio.setSpray(false);
    this.emitHud(true);
    this.render(0);
  }

  start() {
    if (!this.level) return;
    this.state = "playing";
    this.spray.active = false;
    this.spray.requested = false;
    this.spray.spawnAccumulator = 0;
    this.hudSignature = "";
    this.emitHud(true);
    this.notify(this.level.name.toUpperCase(), 900);
  }

  pause() {
    if (this.state !== "playing") return;
    this.state = "paused";
    this.spray.active = false;
    this.spray.requested = false;
    this.audio.setSpray(false);
  }

  resume() {
    if (this.state !== "paused") return;
    this.state = "playing";
    this.lastFrame = performance.now();
  }

  stop() {
    this.state = "idle";
    this.spray.active = false;
    this.spray.requested = false;
    this.audio.setSpray(false);
  }

  setSpray(active, aim) {
    if (typeof aim === "number") {
      this.spray.targetX = clamp(NOZZLE_X + aim * 150, 12, WIDTH - 12);
    }
    const requested = Boolean(active) && this.state === "playing";
    this.spray.requested = requested;
    const canSpray = requested && this.water > 0.01;
    if (canSpray === this.spray.active) return;
    this.spray.active = canSpray;
    this.audio.setSpray(canSpray);
    if (!canSpray) this.spray.spawnAccumulator = 0;
  }

  jump() {
    if (this.state !== "playing") return;
    this.jumpBuffer = 0.13;
  }

  loop(now) {
    const dt = Math.min(0.05, Math.max(0, (now - this.lastFrame) / 1000));
    this.lastFrame = now;
    this.animTime += dt;
    this.update(dt);
    this.render(dt);
    requestAnimationFrame(this.loop);
  }

  update(dt) {
    if (this.state === "dying") {
      this.deathTimer -= dt;
      this.updateParticles(dt);
      this.updateFires(dt);
      this.shake = Math.max(0, this.shake - dt * 12);
      this.hitFlash = Math.max(0, this.hitFlash - dt * 1.8);
      if (this.deathTimer <= 0) {
        this.state = "gameover";
        this.spray.active = false;
        this.spray.requested = false;
        this.audio.setSpray(false);
        this.emitHud(true);
        this.callbacks.onGameOver?.(this.stats());
      }
      return;
    }

    if (this.state !== "playing") {
      this.shake = Math.max(0, this.shake - dt * 12);
      this.hitFlash = Math.max(0, this.hitFlash - dt * 1.8);
      if (this.state === "complete") {
        this.updateParticles(dt);
        this.updateFires(dt);
      }
      return;
    }

    this.elapsed += dt;
    this.iFrames = Math.max(0, this.iFrames - dt);
    this.wetTimer = Math.max(0, this.wetTimer - dt);
    this.wetSoundCooldown = Math.max(0, this.wetSoundCooldown - dt);
    this.shake = Math.max(0, this.shake - dt * 14);
    this.hitFlash = Math.max(0, this.hitFlash - dt * 2.4);
    this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
    this.coyote = Math.max(0, this.coyote - dt);

    this.updateAim(dt);
    this.updateHero(dt);
    this.camera = this.hero.x - HERO_SCREEN_X;
    this.updateBottles(dt);
    this.updateSpray(dt);
    this.updateDroplets(dt);
    this.updateFires(dt);
    this.updateParticles(dt);
    this.emitHud();

    if (this.hero.x >= this.level.length - 8) {
      this.finishLevel();
    }
  }

  updateAim(dt) {
    const blend = Math.min(1, dt * 17);
    this.spray.displayX += (this.spray.targetX - this.spray.displayX) * blend;
    const normalized = (this.spray.displayX - NOZZLE_X) / 150;
    this.audio.updateSpray(normalized);
  }

  updateHero(dt) {
    if (this.jumpBuffer > 0 && (this.hero.grounded || this.coyote > 0)) {
      this.hero.vy = JUMP_SPEED;
      this.hero.grounded = false;
      this.coyote = 0;
      this.jumpBuffer = 0;
      this.audio.play("jump", 0.33, randBetween(0.96, 1.06));
      this.spawnDust(this.hero.x - this.camera + HERO_W / 2, GROUND_Y - 1, 5);
    }

    if (!this.hero.grounded) {
      this.hero.vy += GRAVITY * dt;
      this.hero.y += this.hero.vy * dt;
      if (this.hero.y + HERO_H >= GROUND_Y) {
        const wasFalling = this.hero.vy > 120;
        this.hero.y = GROUND_Y - HERO_H;
        this.hero.vy = 0;
        this.hero.grounded = true;
        this.coyote = 0.09;
        if (wasFalling) {
          this.audio.play("land", 0.22, randBetween(0.92, 1.04));
          this.spawnDust(this.hero.x - this.camera + HERO_W / 2, GROUND_Y - 1, 7);
        }
      }
    } else {
      this.coyote = 0.09;
    }

    const speedFactor = this.wetTimer > 0 ? WET_SLOW_FACTOR : 1;
    this.hero.x += this.level.speed * speedFactor * dt;

    for (const fire of this.fires) {
      if (fire.out || !fire.blocks) continue;
      const bounds = this.fireBounds(fire);
      // Once a fire has burnt down enough, the hero can clear it with a jump.
      if (bounds.height <= FIRE_JUMPABLE_HEIGHT) continue;
      const fireTop = GROUND_Y - bounds.height;
      const verticalOverlap = this.hero.y + HERO_H > fireTop + 3;
      const nearWall = this.hero.x + HERO_W + 2 >= bounds.left;
      if (verticalOverlap && nearWall && this.hero.x < bounds.left + bounds.width) {
        this.hero.x = bounds.left - HERO_W - 2;
        this.damageHero(fire);
        break;
      }
    }

    for (const fire of this.fires) {
      if (fire.out) continue;
      const bounds = this.fireBounds(fire);
      const fireTop = GROUND_Y - bounds.height;
      const fireLeft = bounds.left + 2;
      const fireRight = bounds.left + bounds.width - 2;
      const overlapX = this.hero.x + HERO_W > fireLeft && this.hero.x < fireRight;
      const overlapY = this.hero.y + HERO_H > fireTop + 5;
      if (overlapX && overlapY) {
        this.damageHero(fire);
      }
    }
  }

  updateBottles(dt) {
    for (const bottle of this.bottles) {
      if (bottle.collected) continue;
      bottle.bobPhase += dt * 2.8;
      const screenX = bottle.x - this.camera;
      if (screenX < -24 || screenX > WIDTH + 24) continue;

      const centerY = GROUND_Y - bottle.height;
      const heroLeft = HERO_SCREEN_X;
      const heroRight = HERO_SCREEN_X + HERO_W;
      const heroTop = this.hero.y;
      const heroBottom = this.hero.y + HERO_H;
      const overlapX = heroRight > screenX - BOTTLE_W / 2 && heroLeft < screenX + BOTTLE_W / 2;
      const overlapY = heroBottom > centerY - BOTTLE_H / 2 && heroTop < centerY + BOTTLE_H / 2;

      if (overlapX && overlapY) {
        bottle.collected = true;
        this.water = Math.min(this.maxWater, this.water + WATER_BOTTLE_AMOUNT);
        this.emptyNotified = false;
        this.spawnSplash(screenX, centerY, 7);
        this.audio.play("splash", 0.3, 1.08);
        this.notify(`WATER +${WATER_BOTTLE_AMOUNT}`, 720);
        this.emitHud(true);
      }
    }
  }

  damageHero(fire) {
    if (this.iFrames > 0 || this.state !== "playing") return;
    this.hearts -= 1;
    this.iFrames = 1.35;
    this.shake = Math.max(this.shake, 4.5);
    this.hitFlash = 0.55;
    this.audio.play("hit", 0.46, randBetween(0.91, 0.99));
    this.spawnBurst(
      this.hero.x - this.camera + HERO_W / 2,
      this.hero.y + HERO_H * 0.45,
      10,
      "ember"
    );
    this.emitHud(true);

    if (this.hearts <= 0) {
      this.hearts = 0;
      this.state = "dying";
      this.deathTimer = 0.95;
      this.spray.active = false;
      this.spray.requested = false;
      this.audio.setSpray(false);
      this.emitHud(true);
    }
  }

  updateSpray(dt) {
    const wantsWater = this.spray.requested && this.state === "playing";

    if (!wantsWater || this.water <= 0) {
      if (this.spray.active) {
        this.spray.active = false;
        this.spray.spawnAccumulator = 0;
        this.audio.setSpray(false);
      }
      if (wantsWater && this.water <= 0 && !this.emptyNotified) {
        this.emptyNotified = true;
        this.notify("WATER OP!", 900);
      }
      return;
    }

    if (!this.spray.active) {
      this.spray.active = true;
      this.audio.setSpray(true);
    }

    this.water = Math.max(0, this.water - WATER_USE_RATE * dt);
    this.spray.spawnAccumulator += dt * WATER_SPAWN_RATE;
    while (this.spray.spawnAccumulator >= 1) {
      this.spray.spawnAccumulator -= 1;
      this.spawnDroplet();
    }

    if (this.water <= 0) {
      this.spray.active = false;
      this.spray.spawnAccumulator = 0;
      this.audio.setSpray(false);
      if (!this.emptyNotified) {
        this.emptyNotified = true;
        this.notify("WATER OP!", 900);
      }
    }
  }

  shotFromTarget(targetX, spread = 0) {
    const dx = targetX + spread - NOZZLE_X;
    const dy = GROUND_Y - 1 - NOZZLE_Y;
    const t = WATER_FLIGHT_TIME;
    const gravity = WATER_GRAVITY;
    const vx = dx / t;
    const vy = (dy - 0.5 * gravity * t * t) / t;
    return { vx, vy, gravity, t };
  }

  spawnDroplet() {
    if (this.droplets.length > 260) return;
    const spread = randBetween(-4.5, 4.5);
    const shot = this.shotFromTarget(this.spray.displayX, spread);
    const angle = Math.atan2(shot.vx, shot.vy);
    const jitter = randBetween(-0.018, 0.018);
    this.droplets.push({
      x: NOZZLE_X + Math.sin(angle) * 5,
      y: NOZZLE_Y + Math.cos(angle) * 5,
      vx: shot.vx * (1 + jitter),
      vy: shot.vy * (1 + jitter),
      size: Math.random() < 0.25 ? 2 : 1,
      life: 1.1
    });
  }

  updateDroplets(dt) {
    for (let i = this.droplets.length - 1; i >= 0; i -= 1) {
      const drop = this.droplets[i];
      drop.vy += WATER_GRAVITY * dt;
      drop.x += drop.vx * dt;
      drop.y += drop.vy * dt;
      drop.life -= dt;

      let hit = false;
      for (const fire of this.fires) {
        if (fire.out) continue;
        const bounds = this.fireBounds(fire);
        const hitWidth = Math.max(bounds.width, FIRE_HIT_MIN_W);
        const hitHeight = Math.max(bounds.height, FIRE_HIT_MIN_H);
        const left = bounds.left - this.camera + (bounds.width - hitWidth) / 2;
        const top = GROUND_Y - hitHeight;
        const right = left + hitWidth;
        if (drop.x >= left - 4 && drop.x <= right + 4 && drop.y >= top - 2 && drop.y <= GROUND_Y + 1) {
          this.waterHitFire(fire, drop.x, drop.y);
          hit = true;
          break;
        }
      }

      if (!hit) {
        const heroLeft = HERO_SCREEN_X - 1;
        const heroRight = HERO_SCREEN_X + HERO_W + 1;
        const heroTop = this.hero.y - 1;
        const heroBottom = this.hero.y + HERO_H + 1;
        if (drop.x >= heroLeft && drop.x <= heroRight && drop.y >= heroTop && drop.y <= heroBottom) {
          this.wetHero(drop.x, drop.y);
          hit = true;
        }
      }

      if (!hit && drop.y >= GROUND_Y - 1) {
        this.spawnSplash(drop.x, GROUND_Y - 1, 2);
        hit = true;
      }

      if (hit || drop.life <= 0 || drop.x < -20 || drop.x > WIDTH + 20) {
        this.droplets.splice(i, 1);
      }
    }
  }

  wetHero(x, y) {
    this.wetTimer = WET_SLOW_DURATION;
    this.spawnSplash(x, y, 2);
    if (this.wetSoundCooldown <= 0) {
      this.wetSoundCooldown = 0.22;
      this.audio.play("splash", 0.18, 1.16);
    }
  }

  waterHitFire(fire, x, y) {
    fire.hp -= WATER_DAMAGE;
    fire.wetTimer = Math.max(fire.wetTimer, 0.22);
    fire.flashTimer = 0.12;

    if (Math.random() < 0.17) {
      this.spawnParticle({
        kind: "steam",
        x: x + randBetween(-3, 3),
        y: y + randBetween(-2, 1),
        vx: randBetween(-8, 8),
        vy: randBetween(-34, -12),
        gravity: -8,
        life: randBetween(0.28, 0.55),
        size: Math.random() < 0.4 ? 3 : 2
      });
    }

    if (fire.hp <= 0) {
      this.extinguishFire(fire);
    }
  }

  extinguishFire(fire) {
    if (fire.out) return;
    fire.out = true;
    fire.outTimer = 0;
    fire.hp = 0;
    this.extinguished += 1;
    this.audio.play("extinguish", 0.38, randBetween(0.92, 1.02));
    this.shake = Math.max(this.shake, 1.6);
    this.spawnSteamBurst(fire.worldX - this.camera + fire.width / 2, GROUND_Y - 4, fire.width);
    this.emitHud(true);

    if (fire.required) {
      this.notify("GEBLUST!", 720);
    }
    if (this.extinguished === this.fires.length) {
      this.notify("ALLES GEBLUST!", 1100);
    }
  }

  updateFires(dt) {
    for (const fire of this.fires) {
      fire.wetTimer = Math.max(0, fire.wetTimer - dt);
      fire.flashTimer = Math.max(0, fire.flashTimer - dt);
      fire.outTimer += dt;

      if (!fire.out) {
        const bounds = this.fireBounds(fire);
        fire.smokeTimer -= dt;
        if (fire.smokeTimer <= 0) {
          fire.smokeTimer = randBetween(0.24, 0.5);
          const screenX = fire.worldX - this.camera + fire.width / 2;
          if (screenX > -30 && screenX < WIDTH + 30 && this.particles.length < 220) {
            this.spawnParticle({
              kind: "smoke",
              x: screenX + randBetween(-bounds.width * 0.35, bounds.width * 0.35),
              y: GROUND_Y - bounds.height * randBetween(0.35, 0.75),
              vx: randBetween(2, 9),
              vy: randBetween(-22, -10),
              gravity: -2,
              life: randBetween(0.8, 1.6),
              size: Math.random() < 0.3 ? 4 : 3
            });
          }
        }
        if (Math.random() < dt * 2.5) {
          const screenX = fire.worldX - this.camera + fire.width / 2;
          if (screenX > -20 && screenX < WIDTH + 20) {
            this.spawnParticle({
              kind: "ember",
              x: screenX + randBetween(-bounds.width * 0.4, bounds.width * 0.4),
              y: GROUND_Y - bounds.height * randBetween(0.3, 0.9),
              vx: randBetween(-8, 8),
              vy: randBetween(-30, -8),
              gravity: 20,
              life: randBetween(0.35, 0.8),
              size: 1
            });
          }
        }
      }
    }
  }

  fireScale(fire) {
    const health = clamp(fire.hp / fire.maxHp, 0, 1);
    const shrink = clamp((FIRE_SHRINK_START - health) / FIRE_SHRINK_START, 0, 1);
    return 1 - (1 - FIRE_SHRINK_MIN) * shrink;
  }

  fireBounds(fire) {
    const scale = this.fireScale(fire);
    const width = fire.width * scale;
    const height = fire.height * scale;
    return {
      scale,
      width,
      height,
      left: fire.worldX + (fire.width - width) / 2
    };
  }

  finishLevel() {
    if (this.state !== "playing") return;
    this.state = "complete";
    this.spray.active = false;
    this.spray.requested = false;
    this.audio.setSpray(false);
    this.audio.play("complete", 0.5);
    this.spawnConfetti();
    this.emitHud(true);
    this.callbacks.onComplete?.(this.stats());
  }

  stats() {
    return {
      levelId: this.level?.id || 1,
      hearts: this.hearts,
      time: this.elapsed,
      timeLabel: formatTime(this.elapsed),
      extinguished: this.extinguished,
      totalFires: this.fires.length,
      water: this.water,
      maxWater: this.maxWater
    };
  }

  emitHud(force = false) {
    if (!this.level) return;
    const seconds = Math.floor(this.elapsed);
    const signature = `${this.hearts}|${seconds}|${this.extinguished}|${Math.ceil(this.water)}|${this.state}`;
    if (!force && signature === this.hudSignature) return;
    this.hudSignature = signature;
    this.callbacks.onHud?.({
      levelId: this.level.id,
      levelName: this.level.name,
      hearts: this.hearts,
      maxHearts: MAX_HEARTS,
      time: seconds,
      timeLabel: formatTime(this.elapsed),
      extinguished: this.extinguished,
      totalFires: this.fires.length,
      water: this.water,
      maxWater: this.maxWater,
      state: this.state
    });
  }

  notify(message, duration = 900) {
    this.callbacks.onToast?.(message, duration);
  }

  updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const particle = this.particles[i];
      particle.life -= dt;
      if (particle.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      particle.vy += particle.gravity * dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vx *= 1 - Math.min(0.8, dt * 0.45);
      if (particle.kind === "smoke" || particle.kind === "steam") {
        particle.size += dt * 2.4;
      }
    }
  }

  spawnParticle(options) {
    const life = Math.max(0.05, options.life);
    this.particles.push({
      kind: options.kind || "dust",
      x: options.x,
      y: options.y,
      vx: options.vx || 0,
      vy: options.vy || 0,
      gravity: options.gravity || 0,
      life,
      maxLife: life,
      size: options.size || 1
    });
  }

  spawnSplash(x, y, amount = 4) {
    for (let i = 0; i < amount; i += 1) {
      this.spawnParticle({
        kind: "splash",
        x: x + randBetween(-2, 2),
        y,
        vx: randBetween(-30, 30),
        vy: randBetween(-62, -24),
        gravity: 210,
        life: randBetween(0.2, 0.42),
        size: Math.random() < 0.35 ? 2 : 1
      });
    }
  }

  spawnSteamBurst(x, y, width) {
    const amount = 14 + Math.floor(width * 0.25);
    for (let i = 0; i < amount; i += 1) {
      this.spawnParticle({
        kind: "steam",
        x: x + randBetween(-width * 0.5, width * 0.5),
        y: y + randBetween(-30, 2),
        vx: randBetween(-20, 20),
        vy: randBetween(-72, -20),
        gravity: -10,
        life: randBetween(0.5, 1.15),
        size: Math.random() < 0.35 ? 4 : 3
      });
    }
    for (let i = 0; i < 8; i += 1) {
      this.spawnParticle({
        kind: "ember",
        x: x + randBetween(-width * 0.45, width * 0.45),
        y: y - randBetween(0, 22),
        vx: randBetween(-35, 35),
        vy: randBetween(-52, -10),
        gravity: 130,
        life: randBetween(0.3, 0.7),
        size: 1
      });
    }
  }

  spawnBurst(x, y, amount, kind) {
    for (let i = 0; i < amount; i += 1) {
      this.spawnParticle({
        kind,
        x: x + randBetween(-4, 4),
        y: y + randBetween(-4, 4),
        vx: randBetween(-60, 60),
        vy: randBetween(-80, -15),
        gravity: 170,
        life: randBetween(0.3, 0.65),
        size: Math.random() < 0.3 ? 2 : 1
      });
    }
  }

  spawnDust(x, y, amount) {
    for (let i = 0; i < amount; i += 1) {
      this.spawnParticle({
        kind: "dust",
        x: x + randBetween(-4, 4),
        y,
        vx: randBetween(-30, 30),
        vy: randBetween(-18, -4),
        gravity: 40,
        life: randBetween(0.18, 0.38),
        size: Math.random() < 0.35 ? 2 : 1
      });
    }
  }

  spawnConfetti() {
    const colors = ["#ffd34d", "#ff7a21", "#58d9ff", "#65e28a"];
    for (let i = 0; i < 38; i += 1) {
      const color = colors[i % colors.length];
      this.spawnParticle({
        kind: "confetti",
        color,
        x: HERO_SCREEN_X + randBetween(-60, 120),
        y: randBetween(40, 100),
        vx: randBetween(-80, 80),
        vy: randBetween(-90, -10),
        gravity: 170,
        life: randBetween(0.8, 1.6),
        size: Math.random() < 0.4 ? 3 : 2
      });
    }
  }

  render(dt) {
    const ctx = this.ctx;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, WIDTH, HEIGHT);

    if (this.shake > 0.2) {
      ctx.translate(
        Math.round(randBetween(-this.shake, this.shake)),
        Math.round(randBetween(-this.shake, this.shake))
      );
    }

    const theme = THEMES[this.level?.theme] || THEMES.meadow;
    this.drawBackground(theme);
    this.drawGround(theme);
    this.drawDecor();
    this.drawFinish();
    if (this.level) {
      this.drawFires();
      this.drawBottles();
      this.drawHero();
      this.drawDroplets();
      this.drawParticles();
      this.drawAimAndNozzle();
    } else {
      this.drawIdleScene();
    }

    if (this.hitFlash > 0) {
      ctx.globalAlpha = Math.min(0.24, this.hitFlash * 0.35);
      ctx.fillStyle = "#ff3b45";
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  drawBackground(theme) {
    const ctx = this.ctx;
    const bands = 12;
    for (let i = 0; i < bands; i += 1) {
      const t = i / (bands - 1);
      ctx.fillStyle = mixHex(theme.skyTop, theme.skyBottom, t);
      ctx.fillRect(0, Math.floor((i * HEIGHT) / bands), WIDTH, Math.ceil(HEIGHT / bands) + 1);
    }

    if (this.level?.theme === "night") {
      this.drawStars();
      this.drawPixelCircle(260, 36, 15, theme.sun);
      ctx.fillStyle = "rgba(9, 15, 43, .32)";
      ctx.fillRect(250, 22, 26, 30);
    } else {
      this.drawPixelCircle(258, 42, this.level?.theme === "factory" ? 18 : 15, theme.sun);
      ctx.globalAlpha = 0.12;
      ctx.fillStyle = theme.sun;
      this.drawPixelCircle(258, 42, 24, theme.sun);
      ctx.globalAlpha = 1;
    }

    this.drawCloudLayer(theme, 0.045, 0.22);
    this.drawHills(theme);

    if (this.level?.theme === "factory") {
      this.drawFactoryLayer(theme);
    } else if (this.level?.theme === "village") {
      this.drawVillageLayer(theme);
    } else if (this.level?.theme === "night") {
      this.drawPineLayer(theme, 0.24, 118, 0.8);
    } else {
      this.drawTreeLayer(theme);
    }

    ctx.globalAlpha = 0.14;
    ctx.fillStyle = theme.haze;
    ctx.fillRect(0, 105, WIDTH, 34);
    ctx.globalAlpha = 1;
  }

  drawIdleScene() {
    const ctx = this.ctx;
    ctx.fillStyle = "#11162b";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.fillStyle = "#1b2440";
    ctx.fillRect(0, GROUND_Y, WIDTH, HEIGHT - GROUND_Y);
  }

  drawPixelCircle(cx, cy, radius, color) {
    const ctx = this.ctx;
    ctx.fillStyle = color;
    for (let dy = -radius; dy < radius; dy += 4) {
      const half = Math.sqrt(Math.max(0, radius * radius - dy * dy));
      ctx.fillRect(
        Math.round(cx - half),
        Math.round(cy + dy),
        Math.round(half * 2),
        4
      );
    }
  }

  drawCloudLayer(theme, parallax, opacity) {
    const ctx = this.ctx;
    const spacing = 105;
    const offset = this.camera * parallax;
    const base = Math.floor(offset / spacing);
    ctx.globalAlpha = opacity;
    ctx.fillStyle = theme.cloud;
    for (let i = -1; i < 5; i += 1) {
      const index = base + i;
      const x = Math.round(index * spacing - offset + hash(index + 9) * 45);
      const y = 34 + Math.floor(hash(index + 18) * 36);
      const scale = hash(index + 4) > 0.45 ? 1 : 0.72;
      const w = Math.round((24 + hash(index + 22) * 21) * scale);
      const h = Math.round(7 * scale);
      ctx.fillRect(x, y, w, h);
      ctx.fillRect(x + 5, y - 4, Math.round(w * 0.48), h);
      ctx.fillRect(x + Math.round(w * 0.62), y - 2, Math.round(w * 0.28), h);
    }
    ctx.globalAlpha = 1;
  }

  drawHills(theme) {
    const ctx = this.ctx;
    const parallax = 0.11;
    const offset = this.camera * parallax;

    for (let x = -8; x < WIDTH + 8; x += 8) {
      const wx = x + offset;
      const h1 = 30 + Math.sin(wx / 82) * 13 + Math.sin(wx / 39) * 5;
      const h2 = 22 + Math.cos(wx / 58 + 1.2) * 10 + Math.sin(wx / 29) * 4;
      ctx.fillStyle = theme.far;
      ctx.fillRect(x, Math.round(106 - h1), 8, Math.round(h1 + 55));
      ctx.fillStyle = theme.farDark;
      ctx.fillRect(x, Math.round(122 - h2), 8, Math.round(h2 + 35));
    }
  }

  drawTreeLayer(theme) {
    const ctx = this.ctx;
    const spacing = 116;
    const offset = this.camera * 0.29;
    const base = Math.floor(offset / spacing);

    for (let i = -1; i < 5; i += 1) {
      const index = base + i;
      const x = Math.round(index * spacing - offset + hash(index + 31) * 58);
      const y = 106 + Math.round(hash(index + 5) * 8);
      const scale = hash(index + 8) > 0.55 ? 1.15 : 0.86;
      const trunkH = Math.round(24 * scale);
      ctx.fillStyle = theme.trunk;
      ctx.fillRect(x - 2, y - trunkH, 4, trunkH + 15);
      ctx.fillRect(x - 8, y - Math.round(trunkH * 0.65), 7, 3);
      ctx.fillRect(x + 2, y - Math.round(trunkH * 0.8), 7, 3);

      ctx.fillStyle = theme.leaf;
      const crownW = Math.round(24 * scale);
      const crownH = Math.round(18 * scale);
      ctx.fillRect(x - Math.round(crownW / 2), y - trunkH - crownH + 7, crownW, crownH);
      ctx.fillRect(x - Math.round(crownW / 2) + 5, y - trunkH - crownH - 3, crownW - 11, 10);
      ctx.fillRect(x - Math.round(crownW / 2) - 4, y - trunkH - crownH + 12, crownW + 8, 8);
      ctx.fillStyle = theme.leafLight;
      ctx.fillRect(x - Math.round(crownW / 2) + 3, y - trunkH - crownH + 8, 5, 4);
      ctx.fillRect(x + 4, y - trunkH - crownH + 14, 4, 3);
    }
  }

  drawPineLayer(theme, parallax, baseY, alphaScale) {
    const ctx = this.ctx;
    const spacing = 88;
    const offset = this.camera * parallax;
    const base = Math.floor(offset / spacing);
    ctx.globalAlpha = alphaScale;

    for (let i = -1; i < 6; i += 1) {
      const index = base + i;
      const x = Math.round(index * spacing - offset + hash(index + 14) * 44);
      const h = Math.round((34 + hash(index + 28) * 34) * alphaScale);
      const w = Math.round(22 + hash(index + 6) * 14);
      ctx.fillStyle = theme.trunk;
      ctx.fillRect(x - 1, baseY - 5, 2, 7);
      ctx.fillStyle = theme.mid;
      for (let layer = 0; layer < 4; layer += 1) {
        const lw = Math.round(w * (1 - layer * 0.17));
        const y = baseY - 7 - Math.round((h / 4) * layer);
        ctx.fillRect(x - Math.round(lw / 2), y - Math.round(h / 7), lw, Math.round(h / 5.5));
      }
    }
    ctx.globalAlpha = 1;
  }

  drawFactoryLayer(theme) {
    const ctx = this.ctx;
    const spacing = 150;
    const offset = this.camera * 0.22;
    const base = Math.floor(offset / spacing);

    for (let i = -1; i < 4; i += 1) {
      const index = base + i;
      const x = Math.round(index * spacing - offset + hash(index + 2) * 48);
      const h = 40 + Math.round(hash(index + 12) * 36);
      ctx.fillStyle = theme.mid;
      ctx.fillRect(x, 108 - h, 78, h + 42);
      ctx.fillRect(x + 12, 108 - h - 20, 13, 24);
      ctx.fillRect(x + 52, 108 - h - 12, 10, 18);
      ctx.fillStyle = theme.midDark;
      for (let row = 0; row < 3; row += 1) {
        for (let col = 0; col < 4; col += 1) {
          ctx.fillRect(x + 8 + col * 17, 92 - h + row * 13, 6, 5);
        }
      }
      ctx.fillStyle = theme.midDark;
      ctx.fillRect(x + 16, 89 - h - 24, 5, 6);
      ctx.fillStyle = theme.cloud;
      ctx.globalAlpha = 0.12;
      ctx.fillRect(x + 10, 79 - h - 30, 13, 6);
      ctx.fillRect(x + 7, 72 - h - 30, 17, 5);
      ctx.globalAlpha = 1;
    }

    ctx.fillStyle = theme.midDark;
    for (let i = -1; i < 5; i += 1) {
      const x = Math.round(i * 98 - (this.camera * 0.32) % 98);
      ctx.fillRect(x, 103, 2, 54);
      ctx.fillRect(x - 8, 108, 18, 2);
    }
  }

  drawVillageLayer(theme) {
    const ctx = this.ctx;
    const spacing = 118;
    const offset = this.camera * 0.21;
    const base = Math.floor(offset / spacing);

    for (let i = -1; i < 5; i += 1) {
      const index = base + i;
      const x = Math.round(index * spacing - offset + hash(index + 19) * 42);
      const w = 42 + Math.round(hash(index + 3) * 24);
      const h = 27 + Math.round(hash(index + 26) * 18);
      ctx.fillStyle = theme.mid;
      ctx.fillRect(x, 110 - h, w, h + 36);
      ctx.fillStyle = theme.midDark;
      ctx.beginPath();
      ctx.moveTo(x - 4, 110 - h);
      ctx.lineTo(x + w / 2, 110 - h - 17);
      ctx.lineTo(x + w + 4, 110 - h);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#f6b95e";
      ctx.globalAlpha = 0.6;
      ctx.fillRect(x + 8, 99 - h, 6, 8);
      ctx.fillRect(x + w - 15, 99 - h, 6, 8);
      ctx.globalAlpha = 1;
      ctx.fillStyle = theme.midDark;
      ctx.fillRect(x + w * 0.64, 108 - h - 22, 8, 15);
    }
  }

  drawStars() {
    const ctx = this.ctx;
    for (let i = 0; i < 38; i += 1) {
      const x = Math.round((hash(i + 2) * (WIDTH + 40) - (this.camera * 0.015) % (WIDTH + 40) + WIDTH + 40) % (WIDTH + 40)) - 20;
      const y = 8 + Math.floor(hash(i + 11) * 82);
      const pulse = 0.45 + (Math.sin(this.animTime * 1.7 + i) + 1) * 0.22;
      ctx.globalAlpha = pulse;
      ctx.fillStyle = i % 7 === 0 ? "#ffd98a" : "#e7f3ff";
      const size = i % 9 === 0 ? 2 : 1;
      ctx.fillRect(x, y, size, size);
    }
    ctx.globalAlpha = 1;
  }

  drawGround(theme) {
    const ctx = this.ctx;
    const assets = this.assets.images;
    const themeName = this.level?.theme || "meadow";
    const start = Math.floor(this.camera / 18) * 18 - 18;
    const end = this.camera + WIDTH + 36;
    const topTile = themeName === "meadow"
      ? assets.grass
      : themeName === "night"
        ? assets.rock
        : assets.dirt;
    const bottomTile = themeName === "night" ? assets.rock : assets.dirt;

    ctx.fillStyle = "#603a2c";
    ctx.fillRect(0, GROUND_Y, WIDTH, HEIGHT - GROUND_Y);
    for (let wx = start; wx < end; wx += 18) {
      const sx = Math.round(wx - this.camera);
      ctx.drawImage(topTile, sx, GROUND_Y);
      ctx.drawImage(bottomTile, sx, GROUND_Y + 18);
    }

    const tints = {
      forest: "rgba(70, 37, 26, .3)",
      factory: "rgba(43, 31, 57, .38)",
      village: "rgba(82, 34, 34, .27)",
      night: "rgba(9, 16, 34, .58)"
    };
    if (tints[themeName]) {
      ctx.fillStyle = tints[themeName];
      ctx.fillRect(0, GROUND_Y, WIDTH, HEIGHT - GROUND_Y);
    }

    ctx.fillStyle = "rgba(32, 19, 30, .23)";
    ctx.fillRect(0, HEIGHT - 7, WIDTH, 7);
    ctx.fillStyle = themeName === "night"
      ? "rgba(157, 204, 255, .07)"
      : "rgba(255, 224, 154, .08)";
    ctx.fillRect(0, GROUND_Y - 1, WIDTH, 1);

    if (themeName === "night") {
      ctx.globalAlpha = 0.18;
      ctx.fillStyle = "#ff8d42";
      ctx.fillRect(0, GROUND_Y, WIDTH, 3);
      ctx.globalAlpha = 1;
    }
  }

  drawDecor() {
    const ctx = this.ctx;
    const assets = this.assets.images;
    for (const item of this.decor) {
      const screenX = Math.round(item.x - this.camera);
      if (screenX < -30 || screenX > WIDTH + 30) continue;
      const image = assets[item.kind];
      if (!image) continue;
      ctx.globalAlpha = 0.92;
      ctx.drawImage(image, screenX, GROUND_Y - image.height);
      ctx.globalAlpha = 1;
    }
  }

  drawFinish() {
    if (!this.level) return;
    const screenX = Math.round(this.level.length - this.camera);
    if (screenX < -70 || screenX > WIDTH + 70) return;
    const ctx = this.ctx;
    const base = GROUND_Y;
    const postH = 48;

    ctx.fillStyle = "#4b2e28";
    ctx.fillRect(screenX - 22, base - postH, 5, postH);
    ctx.fillRect(screenX + 18, base - postH, 5, postH);
    ctx.fillStyle = "#7a4c37";
    ctx.fillRect(screenX - 21, base - postH, 2, postH);
    ctx.fillRect(screenX + 19, base - postH, 2, postH);

    for (let row = 0; row < 3; row += 1) {
      for (let col = 0; col < 10; col += 1) {
        ctx.fillStyle = (row + col) % 2 === 0 ? "#f6ecd2" : "#22304b";
        ctx.fillRect(screenX - 22 + col * 5, base - postH - 13 + row * 5, 5, 5);
      }
    }

    ctx.font = '10px "Kenney Pixel", monospace';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#1a2338";
    ctx.fillText("EINDE", screenX + 1, base - postH - 5);
    ctx.fillStyle = "#fff1bf";
    ctx.fillText("EINDE", screenX, base - postH - 6);
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";

    ctx.fillStyle = "rgba(255, 211, 77, .11)";
    ctx.fillRect(screenX - 25, base - postH - 15, 52, postH + 15);
  }

  drawFires() {
    const ctx = this.ctx;
    for (const fire of this.fires) {
      const x = Math.round(fire.worldX - this.camera);
      if (x < -90 || x > WIDTH + 90) continue;
      this.drawFire(fire, x);
    }
  }

  drawFire(fire, x) {
    const ctx = this.ctx;
    const base = GROUND_Y;
    const center = x + fire.width / 2;
    const bounds = this.fireBounds(fire);
    const width = bounds.width;
    const height = bounds.height;
    const left = center - width / 2;
    const active = !fire.out;
    const seed = fire.id.length * 7 + fire.worldX * 0.13;

    if (active) {
      const glow = ctx.createRadialGradient(center, base - height * 0.35, 2, center, base - height * 0.35, Math.max(8, height * 1.35));
      glow.addColorStop(0, "rgba(255, 142, 41, .15)");
      glow.addColorStop(0.55, "rgba(255, 109, 28, .07)");
      glow.addColorStop(1, "rgba(255, 109, 28, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(center - width * 1.3, base - height * 1.5, width * 2.6, height * 1.6);
    }

    if (fire.type === "barrel") {
      // The barrel itself stays put; only the flames on top die down.
      ctx.drawImage(this.assets.images.barrel, Math.round(center - 9), base - 18);
      ctx.fillStyle = "#4b2921";
      ctx.fillRect(Math.round(center - 7), base - 4, 14, 4);
    } else if (fire.type === "camp" || fire.type === "wide") {
      // Logs are the fuel and keep their footprint while the flames shrink.
      ctx.fillStyle = "#4a2b22";
      ctx.fillRect(x + 2, base - 5, fire.width - 4, 4);
      ctx.fillStyle = "#6d402b";
      ctx.fillRect(x + 5, base - 7, Math.max(5, fire.width * 0.28), 3);
      ctx.fillRect(x + fire.width * 0.55, base - 8, Math.max(5, fire.width * 0.26), 3);
    } else {
      ctx.fillStyle = "#3d2220";
      ctx.fillRect(left + 1, base - 6, Math.max(2, width - 2), 6);
    }

    if (active) {
      const flameBase = fire.type === "barrel" ? base - 13 : base - 3;
      const flameHeight = Math.max(4, height - (fire.type === "barrel" ? 13 : 3));
      const wet = fire.wetTimer > 0 ? 0.82 : 1;
      this.drawFlameCluster(
        center,
        flameBase,
        width,
        flameHeight * wet,
        this.animTime,
        seed,
        fire.flashTimer > 0
      );

      if (fire.type === "wide") {
        this.drawFlameCluster(
          center - width * 0.3,
          flameBase,
          width * 0.56,
          flameHeight * 0.68,
          this.animTime + 0.4,
          seed + 4,
          fire.flashTimer > 0
        );
        this.drawFlameCluster(
          center + width * 0.31,
          flameBase,
          width * 0.54,
          flameHeight * 0.75,
          this.animTime + 0.8,
          seed + 8,
          fire.flashTimer > 0
        );
      }

      if (fire.type === "giant") {
        this.drawFlameCluster(
          center - width * 0.26,
          flameBase,
          width * 0.55,
          flameHeight * 0.75,
          this.animTime + 0.3,
          seed + 12,
          fire.flashTimer > 0
        );
        this.drawFlameCluster(
          center + width * 0.26,
          flameBase,
          width * 0.55,
          flameHeight * 0.82,
          this.animTime + 0.6,
          seed + 19,
          fire.flashTimer > 0
        );
      }

      const labelHeight = Math.max(height, 18);
      if (fire.required && height > FIRE_JUMPABLE_HEIGHT) {
        const warningY = base - labelHeight - 20 + Math.round(Math.sin(this.animTime * 4 + seed) * 2);
        ctx.globalAlpha = 0.9;
        ctx.drawImage(this.assets.images.warningTriangle, Math.round(center - 9), warningY);
        ctx.globalAlpha = 1;
      }

      if (fire.hp < fire.maxHp) {
        const barW = Math.max(20, width);
        const barX = Math.round(center - barW / 2);
        const barY = base - labelHeight - 6;
        ctx.fillStyle = "rgba(14, 15, 25, .72)";
        ctx.fillRect(barX - 1, barY - 1, barW + 2, 5);
        ctx.fillStyle = "#ffce48";
        ctx.fillRect(barX, barY, Math.max(0, Math.round(barW * (fire.hp / fire.maxHp))), 3);
      }
    } else {
      ctx.globalAlpha = 0.8;
      ctx.fillStyle = "#baa58f";
      for (let i = 0; i < 4; i += 1) {
        const px = left + 3 + hash(seed + i) * Math.max(1, width - 7);
        const py = base - 4 - hash(seed + i + 9) * 6;
        ctx.fillRect(Math.round(px), Math.round(py), 3, 3);
      }
      ctx.fillStyle = "rgba(24, 24, 31, .35)";
      ctx.fillRect(left + 2, base - 4, Math.max(1, width - 4), 3);
      ctx.globalAlpha = 1;
    }
  }

  drawFlameCluster(cx, baseY, width, height, time, seed, flash) {
    const ctx = this.ctx;
    const layers = [
      { color: flash ? "#ffdf9b" : "#a82a1e", width: width, height: height, phase: 0 },
      { color: flash ? "#fff2c9" : "#ef5a1d", width: width * 0.78, height: height * 0.84, phase: 1.2 },
      { color: flash ? "#ffffff" : "#ffb11a", width: width * 0.5, height: height * 0.61, phase: 2.4 },
      { color: flash ? "#ffffff" : "#ffe66a", width: width * 0.27, height: height * 0.37, phase: 3.3 }
    ];

    for (const layer of layers) {
      const fl = 0.84 + Math.sin(time * 8.5 + seed + layer.phase) * 0.09 + Math.sin(time * 14.7 + seed * 0.4) * 0.04;
      const w = Math.max(3, layer.width);
      const h = Math.max(5, layer.height * fl);
      const step = Math.max(1, Math.round(w / 8));
      const left = cx - w / 2;
      const cols = Math.ceil(w / step);

      ctx.fillStyle = layer.color;
      for (let i = 0; i < cols; i += 1) {
        const px = left + i * step;
        const rel = (i + 0.5) / cols;
        const taper = Math.sin(rel * Math.PI);
        const wobble = Math.sin(time * 10 + seed + i * 0.9 + layer.phase) * (height * 0.045);
        const colH = h * (0.34 + taper * 0.66) + wobble;
        ctx.fillRect(Math.round(px), Math.round(baseY - colH), Math.ceil(step), Math.ceil(colH));
      }
    }
  }

  drawBottles() {
    const ctx = this.ctx;
    for (const bottle of this.bottles) {
      if (bottle.collected) continue;
      const screenX = bottle.x - this.camera;
      if (screenX < -24 || screenX > WIDTH + 24) continue;
      const bob = Math.round(Math.sin(bottle.bobPhase) * 2);
      const cx = Math.round(screenX);
      const cy = Math.round(GROUND_Y - bottle.height + bob);
      const top = cy - 6;

      ctx.globalAlpha = 0.22;
      ctx.fillStyle = "#58d9ff";
      ctx.fillRect(cx - 6, top - 3, 12, 17);
      ctx.globalAlpha = 1;

      ctx.fillStyle = "#173044";
      ctx.fillRect(cx - 4, top, 8, BOTTLE_H);
      ctx.fillStyle = "#58d9ff";
      ctx.fillRect(cx - 3, top + 4, 6, 8);
      ctx.fillStyle = "#bff4ff";
      ctx.fillRect(cx - 2, top + 5, 2, 5);
      ctx.fillStyle = "#2b3348";
      ctx.fillRect(cx - 2, top - 3, 4, 3);
      ctx.fillStyle = "#8aa0b5";
      ctx.fillRect(cx - 2, top - 1, 4, 2);
      ctx.fillStyle = "#d7f9ff";
      ctx.fillRect(cx - 1, top - 2, 1, 1);
    }
  }

  drawHero() {
    const ctx = this.ctx;
    const hero = this.hero;
    const y = hero.y + HERO_DRAW_OFFSET_Y;
    const x = HERO_SCREEN_X + HERO_DRAW_OFFSET_X;
    const runFrame = Math.floor(this.animTime * 10) % 2;
    let image = hero.grounded ? (runFrame === 0 ? this.assets.images.heroC : this.assets.images.heroD) : this.assets.images.heroD;

    if (hero.grounded) {
      ctx.globalAlpha = 0.28;
      ctx.fillStyle = "#1f1721";
      ctx.fillRect(HERO_SCREEN_X - 3, GROUND_Y - 2, 18, 2);
      ctx.fillRect(HERO_SCREEN_X, GROUND_Y - 3, 12, 1);
      ctx.globalAlpha = 1;
    }

    if (this.iFrames > 0 && Math.floor(this.iFrames * 18) % 2 === 0) {
      ctx.globalAlpha = 0.38;
    }

    ctx.save();
    if (this.state === "dying") {
      ctx.translate(x + 9, y + 9);
      ctx.rotate(-0.35);
      ctx.drawImage(image, -9, -9);
    } else {
      const bob = hero.grounded && runFrame === 1 ? -1 : 0;
      ctx.drawImage(image, x, Math.round(y + bob));
    }
    ctx.restore();
    ctx.globalAlpha = 1;

    if (this.wetTimer > 0 && this.state === "playing") {
      ctx.globalAlpha = 0.24;
      ctx.fillStyle = "#58d9ff";
      ctx.fillRect(x + 1, Math.round(y) + 3, HERO_W - 1, HERO_H - 3);
      ctx.globalAlpha = 0.7;
      ctx.fillRect(x + 2, Math.round(y) + 5, 2, 2);
      ctx.fillRect(x + 8, Math.round(y) + 10, 2, 2);
      ctx.globalAlpha = 1;
    }

    if (this.state === "playing" && !this.spray.active) {
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = "#d7f8ff";
      ctx.fillRect(HERO_SCREEN_X + HERO_W / 2 - 1, y - 6, 2, 2);
      ctx.globalAlpha = 1;
    }
  }

  drawDroplets() {
    const ctx = this.ctx;
    for (const drop of this.droplets) {
      ctx.fillStyle = drop.size > 1 ? "#d7f9ff" : "#63dfff";
      ctx.fillRect(Math.round(drop.x), Math.round(drop.y), drop.size, Math.max(1, drop.size + 1));
      if (drop.size > 1) {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(Math.round(drop.x), Math.round(drop.y), 1, 1);
      }
    }
  }

  drawParticles() {
    const ctx = this.ctx;
    for (const particle of this.particles) {
      const alpha = clamp(particle.life / particle.maxLife, 0, 1);
      if (particle.kind === "smoke") {
        ctx.globalAlpha = alpha * 0.25;
        ctx.fillStyle = "#a7a4ad";
      } else if (particle.kind === "steam") {
        ctx.globalAlpha = alpha * 0.64;
        ctx.fillStyle = "#eafcff";
      } else if (particle.kind === "ember") {
        ctx.globalAlpha = alpha;
        ctx.fillStyle = Math.floor(particle.life * 18) % 2 === 0 ? "#ffd25a" : "#ff7028";
      } else if (particle.kind === "splash") {
        ctx.globalAlpha = alpha * 0.9;
        ctx.fillStyle = "#77e6ff";
      } else if (particle.kind === "confetti") {
        ctx.globalAlpha = alpha;
        ctx.fillStyle = particle.color || "#ffd34d";
      } else {
        ctx.globalAlpha = alpha * 0.7;
        ctx.fillStyle = "#d5b074";
      }
      const size = particle.kind === "smoke" || particle.kind === "steam" ? Math.round(particle.size) : particle.size;
      ctx.fillRect(Math.round(particle.x), Math.round(particle.y), size, size);
    }
    ctx.globalAlpha = 1;
  }

  drawAimAndNozzle() {
    if (this.state === "complete" || this.state === "gameover") return;
    const ctx = this.ctx;
    const targetX = this.spray.displayX;
    const shot = this.shotFromTarget(targetX);
    const angle = Math.atan2(shot.vx, shot.vy);
    const active = this.spray.active;

    // Dotted ballistic preview.
    ctx.globalAlpha = active ? 0.72 : 0.28;
    for (let i = 1; i <= 11; i += 1) {
      const t = (i / 11) * WATER_FLIGHT_TIME;
      const x = NOZZLE_X + Math.sin(angle) * 5 + shot.vx * t;
      const y = NOZZLE_Y + Math.cos(angle) * 5 + shot.vy * t + 0.5 * shot.gravity * t * t;
      if (y > GROUND_Y) break;
      ctx.fillStyle = i % 3 === 0 ? "#e7fdff" : "#5bdcff";
      ctx.fillRect(Math.round(x), Math.round(y), i % 3 === 0 ? 2 : 1, 2);
    }

    // Impact marker.
    const markerY = GROUND_Y - 5;
    ctx.fillStyle = active ? "#e6feff" : "rgba(180, 245, 255, .65)";
    ctx.fillRect(Math.round(targetX) - 5, markerY, 3, 2);
    ctx.fillRect(Math.round(targetX) + 3, markerY, 3, 2);
    ctx.fillRect(Math.round(targetX) - 1, markerY - 4, 2, 3);
    ctx.fillRect(Math.round(targetX) - 1, markerY + 3, 2, 2);
    ctx.globalAlpha = 1;

    // Mounting plate and hose.
    ctx.fillStyle = "#2b3348";
    ctx.fillRect(NOZZLE_X - 16, 17, 32, 10);
    ctx.fillStyle = "#69758d";
    ctx.fillRect(NOZZLE_X - 14, 18, 28, 3);
    ctx.fillStyle = "#151c2d";
    ctx.fillRect(NOZZLE_X - 3, 3, 6, 16);
    ctx.fillStyle = "#42526d";
    ctx.fillRect(NOZZLE_X - 1, 4, 2, 14);

    // Rotating nozzle. The canvas y-axis points down, so the visual rotation
    // is the opposite of the ballistic angle used for the water stream.
    ctx.save();
    ctx.translate(NOZZLE_X, NOZZLE_Y);
    ctx.rotate(-angle);
    ctx.fillStyle = "#1b2334";
    ctx.fillRect(-6, -2, 12, 7);
    ctx.fillStyle = "#9aa9bc";
    ctx.fillRect(-4, 0, 8, 9);
    ctx.fillStyle = "#d5e2eb";
    ctx.fillRect(-2, 2, 4, 6);
    ctx.fillStyle = active ? "#75e4ff" : "#41657b";
    ctx.fillRect(-2, 8, 4, 2);
    ctx.restore();

    if (active) {
      const tipX = NOZZLE_X + Math.sin(angle) * 8;
      const tipY = NOZZLE_Y + Math.cos(angle) * 8;
      ctx.globalAlpha = 0.5 + Math.sin(this.animTime * 18) * 0.18;
      ctx.fillStyle = "#9df3ff";
      ctx.fillRect(Math.round(tipX) - 2, Math.round(tipY), 4, 2);
      ctx.globalAlpha = 1;
    }
  }
}
