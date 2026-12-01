// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward from a
// fresh world for a fixed number of steps, steered by a simple autopilot (of the ways the diver
// could swim, keep clear of eels and urchins, and chase the nearest pearl when that is safe), so
// the frame is what a short game really looks like and the same seed always gives the same frame.
import { EEL, FIELD, PLAYER, STEP, URCHIN } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 26;
const END_LIMIT_SECONDS = 600;
/**
 * How far ahead, in seconds, the autopilot checks each way it could swim: the play scene's pilot
 * looks well ahead and keeps all its lives; the end scene's looks only a moment ahead, so it is
 * caught out once the reef fills up, as a hurried player is.
 */
const HORIZON_PLAY = 0.7;
const HORIZON_END = 0.2;
const SAMPLE = 1 / 30;
/** The eight compass directions, plus staying still. */
const DIRECTIONS = [
  { x: 0, y: 0 },
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
  { x: 0.7071, y: 0.7071 },
  { x: -0.7071, y: 0.7071 },
  { x: 0.7071, y: -0.7071 },
  { x: -0.7071, y: -0.7071 },
];

/** Where an eel's head will be after `t` seconds, and its body phase then. */
function eelAt(eel, t) {
  return { x: eel.x + eel.dir * eel.speed * t, phase: eel.phase + 6 * t, y: eel.y };
}

/** Seconds until swimming in `direction` runs the diver into a hazard; Infinity when it never does. */
function timeToHit(state, direction, horizon) {
  const player = state.player;
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    const x = Math.min(
      FIELD.width - PLAYER.radius,
      Math.max(PLAYER.radius, player.x + direction.x * PLAYER.speed * t),
    );
    const y = Math.min(
      FIELD.sandY - PLAYER.radius,
      Math.max(PLAYER.radius, player.y + direction.y * PLAYER.speed * t),
    );
    for (let index = 0; index < state.eels.length; index += 1) {
      const eel = state.eels[index];
      if (!eel.active) continue;
      const future = eelAt(eel, t);
      for (let segment = 0; segment <= 4; segment += 1) {
        const bx = future.x - eel.dir * segment * (EEL.length / 4);
        const by = future.y + Math.sin(future.phase - segment * 0.8) * EEL.waveAmp * 0.45;
        if (Math.hypot(x - bx, y - by) < PLAYER.radius + EEL.thickness) return t;
      }
    }
    for (let index = 0; index < state.urchins.length; index += 1) {
      const urchin = state.urchins[index];
      if (!urchin.active) continue;
      const uy = urchin.y + urchin.speed * t;
      if (Math.hypot(x - urchin.x, y - uy) < PLAYER.radius + URCHIN.radius - 2) return t;
    }
  }
  return Infinity;
}

/** Of the safe ways to swim, the one toward the nearest pearl; else the one hit last. */
function autopilot(state, horizon) {
  const player = state.player;
  let pearl = null;
  let nearest = Infinity;
  for (let index = 0; index < state.pearls.length; index += 1) {
    const candidate = state.pearls[index];
    if (!candidate.active) continue;
    // Golden pearls are worth chasing a little further.
    const distance = Math.hypot(candidate.x - player.x, candidate.y - player.y) - (candidate.gold ? 120 : 0);
    if (distance < nearest) {
      nearest = distance;
      pearl = candidate;
    }
  }
  const targetX = pearl === null ? FIELD.width / 2 : pearl.x;
  const targetY = pearl === null ? FIELD.height / 2 : pearl.y;
  // How far the diver would swim in half a second, stopping at the target: judging a direction
  // by where it leaves the diver after a full half-second overshoots a nearby pearl and makes
  // the diver hover instead of closing the last few pixels.
  const distToTarget = Math.hypot(targetX - player.x, targetY - player.y);
  const moveTime = Math.min(0.5, distToTarget / PLAYER.speed);
  let best = DIRECTIONS[0];
  let bestScore = -Infinity;
  for (let index = 0; index < DIRECTIONS.length; index += 1) {
    const direction = DIRECTIONS[index];
    const time = timeToHit(state, direction, horizon);
    const afterX = player.x + direction.x * PLAYER.speed * moveTime;
    const afterY = player.y + direction.y * PLAYER.speed * moveTime;
    const closing = -(Math.hypot(targetX - afterX, targetY - afterY));
    // A safe direction beats an unsafe one whatever it chases; among safe ones, chase the pearl.
    const score = time === Infinity ? 10000 + closing : time;
    if (score > bestScore) {
      bestScore = score;
      best = direction;
    }
  }
  return best;
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and return the
 * screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) {
      world.step(STEP, { x: 0, y: 0 }, true);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const horizon = name === 'end' ? HORIZON_END : HORIZON_PLAY;
  for (let index = 0; index < limit / STEP; index += 1) {
    if (world.step(STEP, autopilot(world.state, horizon), false) & EVENT_OVER) break;
  }
  const over = world.state.lives === 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
