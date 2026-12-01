// The game's rules and state, with no drawing and no browser in it: the diver, the pools of
// pearls, eels, urchins and bubbles, spawning, collisions, score, combo, lives and waves.
// step() advances one fixed step and returns what happened as bit flags, so the caller can
// react without the world knowing about screens or sound. Nothing here allocates after
// createWorld returns.
import {
  COMBO_MAX, EEL, FIELD, GOLD, LIVES, PEARL, PLAYER, POOL, URCHIN, WAVE,
} from './config.js';

export const EVENT_CATCH = 1;
export const EVENT_GOLD = 2;
export const EVENT_HIT = 4;
export const EVENT_WAVE = 8;
export const EVENT_OVER = 16;

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/** Pearls to collect to clear the current wave. */
export function quotaFor(wave) {
  return WAVE.quotaBase + WAVE.quotaPerWave * (wave - 1);
}

export function createWorld(random) {
  const player = {
    x: FIELD.width / 2,
    y: FIELD.height * 0.55,
    vx: 0,
    vy: 0,
    invulnerable: 0,
    face: 1,
  };
  const pearls = [];
  for (let index = 0; index < POOL.pearls; index += 1) {
    pearls.push({ active: false, gold: false, baseX: 0, x: 0, y: 0, speed: 0, sway: 0, phase: 0 });
  }
  const eels = [];
  for (let index = 0; index < POOL.eels; index += 1) {
    eels.push({ active: false, x: 0, y: 0, dir: 1, speed: 0, phase: 0 });
  }
  const urchins = [];
  for (let index = 0; index < POOL.urchins; index += 1) {
    urchins.push({ active: false, x: 0, y: 0, speed: 0, rot: 0 });
  }
  const bubbles = [];
  for (let index = 0; index < POOL.bubbles; index += 1) {
    bubbles.push({ active: false, x: 0, y: 0, speed: 0, size: 0, wobble: 0 });
  }
  const state = {
    player,
    pearls,
    eels,
    urchins,
    bubbles,
    score: 0,
    lives: LIVES,
    wave: 1,
    collected: 0,
    streak: 0,
    elapsed: 0,
    banner: '',
    bannerTimer: 0,
    pearlTimer: 0,
    eelTimer: 0,
    urchinTimer: 0,
    goldTimer: 0,
  };

  function free(pool) {
    for (let index = 0; index < pool.length; index += 1) {
      if (!pool[index].active) return pool[index];
    }
    return null;
  }

  function spawnPearl(gold) {
    const pearl = free(pearls);
    if (pearl === null) return;
    pearl.active = true;
    pearl.gold = gold;
    pearl.baseX = 40 + random() * (FIELD.width - 80);
    pearl.x = pearl.baseX;
    pearl.y = -20;
    pearl.speed = PEARL.speed + random() * PEARL.speedJitter;
    pearl.sway = PEARL.sway * (0.5 + random());
    pearl.phase = random() * Math.PI * 2;
  }

  function spawnEel() {
    const eel = free(eels);
    if (eel === null) return;
    eel.active = true;
    eel.dir = random() < 0.5 ? 1 : -1;
    eel.x = eel.dir === 1 ? -EEL.length : FIELD.width + EEL.length;
    eel.y = 90 + random() * (FIELD.sandY - 180);
    eel.speed = EEL.speed + EEL.speedPerWave * (state.wave - 1) + random() * 30;
    eel.phase = random() * Math.PI * 2;
  }

  function spawnUrchin() {
    const urchin = free(urchins);
    if (urchin === null) return;
    urchin.active = true;
    urchin.x = 30 + random() * (FIELD.width - 60);
    urchin.y = -URCHIN.radius;
    urchin.speed = URCHIN.speed + URCHIN.speedPerWave * (state.wave - 1);
    urchin.rot = random() * Math.PI * 2;
  }

  function spawnBubble(anyHeight) {
    const bubble = free(bubbles);
    if (bubble === null) return;
    bubble.active = true;
    bubble.x = 30 + random() * (FIELD.width - 60);
    bubble.y = anyHeight ? random() * FIELD.sandY : FIELD.sandY - 4;
    bubble.speed = 24 + random() * 40;
    bubble.size = 2 + random() * 5;
    bubble.wobble = random() * Math.PI * 2;
  }

  function eelInterval() {
    return Math.max(EEL.minInterval, EEL.interval * EEL.intervalScale ** (state.wave - 1));
  }

  /** Distance from the player to the nearest point of an eel's wavy body. */
  function eelDistance(eel) {
    let nearest = Infinity;
    for (let segment = 0; segment <= 4; segment += 1) {
      const x = eel.x - eel.dir * segment * (EEL.length / 4);
      const y = eel.y + Math.sin(eel.phase - segment * 0.8) * EEL.waveAmp * 0.45;
      nearest = Math.min(nearest, distance(player.x, player.y, x, y));
    }
    return nearest;
  }

  function reset() {
    player.x = FIELD.width / 2;
    player.y = FIELD.height * 0.55;
    player.vx = 0;
    player.vy = 0;
    player.invulnerable = 0;
    player.face = 1;
    for (const pearl of pearls) pearl.active = false;
    for (const eel of eels) eel.active = false;
    for (const urchin of urchins) urchin.active = false;
    for (const bubble of bubbles) bubble.active = false;
    state.score = 0;
    state.lives = LIVES;
    state.wave = 1;
    state.collected = 0;
    state.streak = 0;
    state.elapsed = 0;
    state.banner = '';
    state.bannerTimer = 0;
    state.pearlTimer = 0.4;
    state.eelTimer = 1.6;
    state.urchinTimer = 2.6;
    state.goldTimer = GOLD.interval;
    spawnPearl(false);
    spawnPearl(false);
    spawnPearl(false);
    for (let index = 0; index < 20; index += 1) spawnBubble(true);
  }

  /**
   * One fixed step. `direction` is {x, y} (each -1..1). With `harmless` set (the title
   * screen's backdrop) things drift but nothing touches the player and nothing scores.
   */
  function step(dt, direction, harmless) {
    let events = 0;
    state.elapsed += dt;
    if (state.bannerTimer > 0) state.bannerTimer = Math.max(0, state.bannerTimer - dt);

    // The diver chases the wanted velocity, so steering feels smooth, not snappy.
    const wantedX = direction.x * PLAYER.speed;
    const wantedY = direction.y * PLAYER.speed;
    const blend = Math.min(1, PLAYER.accel * dt);
    player.vx += (wantedX - player.vx) * blend;
    player.vy += (wantedY - player.vy) * blend;
    player.x = Math.min(FIELD.width - PLAYER.radius, Math.max(PLAYER.radius, player.x + player.vx * dt));
    player.y = Math.min(FIELD.sandY - PLAYER.radius, Math.max(PLAYER.radius, player.y + player.vy * dt));
    if (player.vx > 20) player.face = 1;
    else if (player.vx < -20) player.face = -1;
    if (player.invulnerable > 0) player.invulnerable = Math.max(0, player.invulnerable - dt);

    state.pearlTimer -= dt;
    if (state.pearlTimer <= 0) {
      spawnPearl(false);
      state.pearlTimer += PEARL.interval;
    }
    state.goldTimer -= dt;
    if (state.goldTimer <= 0) {
      spawnPearl(true);
      state.goldTimer += GOLD.interval;
    }
    state.eelTimer -= dt;
    if (state.eelTimer <= 0) {
      spawnEel();
      state.eelTimer += eelInterval();
    }
    state.urchinTimer -= dt;
    if (state.urchinTimer <= 0) {
      spawnUrchin();
      state.urchinTimer += URCHIN.interval;
    }

    for (let index = 0; index < pearls.length; index += 1) {
      const pearl = pearls[index];
      if (!pearl.active) continue;
      pearl.y += pearl.speed * dt;
      pearl.x = pearl.baseX + Math.sin(state.elapsed * 1.3 + pearl.phase) * pearl.sway;
      if (pearl.y > FIELD.sandY + 20) {
        pearl.active = false;
        continue;
      }
      if (harmless) continue;
      const radius = pearl.gold ? GOLD.radius : PEARL.radius;
      if (distance(player.x, player.y, pearl.x, pearl.y) < PLAYER.radius + radius) {
        pearl.active = false;
        state.streak += 1;
        const combo = Math.min(state.streak, COMBO_MAX);
        const points = (pearl.gold ? GOLD.points : PEARL.points) * combo;
        state.score += points;
        state.collected += 1;
        if (pearl.gold) {
          events |= EVENT_GOLD;
          for (let surge = 0; surge < GOLD.surgeEels; surge += 1) spawnEel();
        } else {
          events |= EVENT_CATCH;
        }
        if (state.collected >= quotaFor(state.wave)) {
          state.score += WAVE.clearBonus;
          state.collected = 0;
          state.wave = Math.min(WAVE.max, state.wave + 1);
          state.banner = `WAVE ${state.wave}`;
          state.bannerTimer = 2;
          events |= EVENT_WAVE;
        }
      }
    }

    for (let index = 0; index < eels.length; index += 1) {
      const eel = eels[index];
      if (!eel.active) continue;
      eel.x += eel.dir * eel.speed * dt;
      eel.phase += dt * 6;
      if (eel.x < -EEL.length - 20 || eel.x > FIELD.width + EEL.length + 20) {
        eel.active = false;
        continue;
      }
      if (harmless || player.invulnerable > 0) continue;
      if (eelDistance(eel) < PLAYER.radius + EEL.thickness) {
        state.lives -= 1;
        state.streak = 0;
        player.invulnerable = PLAYER.invulnerable;
        events |= EVENT_HIT;
        if (state.lives === 0) {
          events |= EVENT_OVER;
          return events;
        }
      }
    }

    for (let index = 0; index < urchins.length; index += 1) {
      const urchin = urchins[index];
      if (!urchin.active) continue;
      urchin.y += urchin.speed * dt;
      urchin.rot += dt * 0.8;
      if (urchin.y > FIELD.sandY + URCHIN.radius) {
        urchin.active = false;
        continue;
      }
      if (harmless || player.invulnerable > 0) continue;
      if (distance(player.x, player.y, urchin.x, urchin.y) < PLAYER.radius + URCHIN.radius - 2) {
        state.lives -= 1;
        state.streak = 0;
        player.invulnerable = PLAYER.invulnerable;
        events |= EVENT_HIT;
        if (state.lives === 0) {
          events |= EVENT_OVER;
          return events;
        }
      }
    }

    for (let index = 0; index < bubbles.length; index += 1) {
      const bubble = bubbles[index];
      if (!bubble.active) continue;
      bubble.y -= bubble.speed * dt;
      bubble.x += Math.sin(state.elapsed * 2 + bubble.wobble) * 12 * dt;
      if (bubble.y < 4) {
        bubble.active = false;
        spawnBubble(false);
      }
    }
    return events;
  }

  reset();
  return { state, reset, step };
}
