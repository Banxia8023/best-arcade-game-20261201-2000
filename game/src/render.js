// Drawing only: the world's state and the current screen in, pixels out. The 1280x720 playfield
// is scaled to fit the window and centred, the margin filled with the backdrop colour. Canvas
// shapes and text for the reef, the diver, the HUD and the panels. Text that holds a number is
// rebuilt only when the number changes, so a frame allocates nothing.
import {
  EEL, FIELD, FONT, GOLD, LIVES, PALETTE, PEARL, PLAYER, URCHIN,
} from './config.js';
import { quotaFor } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** The panel's width; its height grows with its lines: room for the title, the lines and the prompt. */
const PANEL = { width: 620, top: 134, line: 34, bottom: 70 };
const HEART_SIZE = 11;
const HEART_GAP = 10;
/** Seaweed strands: fixed x positions and heights along the sand. */
const WEED = [
  { x: 70, height: 130 },
  { x: 180, height: 90 },
  { x: 330, height: 150 },
  { x: 950, height: 110 },
  { x: 1100, height: 160 },
  { x: 1210, height: 95 },
];

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const scoreLabel = cachedLabel('SCORE ');
  const waveLabel = cachedLabel('WAVE ');
  const quotaLabel = cachedLabel('PEARLS ');
  const finalLabel = cachedLabel('SCORE ');
  const bestLabel = cachedLabel('BEST ');
  const comboLabel = cachedLabel('COMBO x');
  let water = null;

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
    water = context.createLinearGradient(0, 0, 0, FIELD.height);
    water.addColorStop(0, PALETTE.waterTop);
    water.addColorStop(0.55, PALETTE.waterMid);
    water.addColorStop(1, PALETTE.waterBottom);
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align) {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function drawHeart(x, y, size, color) {
    context.fillStyle = color;
    context.beginPath();
    context.moveTo(x, y + size * 0.9);
    context.bezierCurveTo(x - size * 1.1, y, x - size * 0.5, y - size * 0.9, x, y - size * 0.25);
    context.bezierCurveTo(x + size * 0.5, y - size * 0.9, x + size * 1.1, y, x, y + size * 0.9);
    context.fill();
  }

  function drawWeed(elapsed) {
    for (let index = 0; index < WEED.length; index += 1) {
      const strand = WEED[index];
      const sway = Math.sin(elapsed * 0.7 + index * 1.3) * 12;
      context.strokeStyle = index % 2 === 0 ? PALETTE.weed : PALETTE.weedDark;
      context.lineWidth = 9;
      context.lineCap = 'round';
      context.beginPath();
      context.moveTo(strand.x, FIELD.sandY);
      context.quadraticCurveTo(
        strand.x + sway * 0.4, FIELD.sandY - strand.height * 0.6,
        strand.x + sway, FIELD.sandY - strand.height,
      );
      context.stroke();
    }
  }

  function drawPearl(pearl) {
    const radius = pearl.gold ? GOLD.radius : PEARL.radius;
    const glow = context.createRadialGradient(pearl.x, pearl.y, 1, pearl.x, pearl.y, radius * 3.2);
    const core = pearl.gold ? PALETTE.gold : PALETTE.pearl;
    glow.addColorStop(0, core);
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    context.fillStyle = glow;
    context.beginPath();
    context.arc(pearl.x, pearl.y, radius * 3.2, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = core;
    context.beginPath();
    context.arc(pearl.x, pearl.y, radius, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = 'rgba(255, 255, 255, 0.85)';
    context.beginPath();
    context.arc(pearl.x - radius * 0.3, pearl.y - radius * 0.35, radius * 0.28, 0, Math.PI * 2);
    context.fill();
  }

  function drawEel(eel, elapsed) {
    const points = [];
    for (let segment = 0; segment <= 4; segment += 1) {
      points.push({
        x: eel.x - eel.dir * segment * (EEL.length / 4),
        y: eel.y + Math.sin(eel.phase - segment * 0.8) * EEL.waveAmp * 0.45,
      });
    }
    context.lineCap = 'round';
    for (let segment = 0; segment < 4; segment += 1) {
      context.strokeStyle = segment % 2 === 0 ? PALETTE.eel : PALETTE.eelBelly;
      context.lineWidth = EEL.thickness * 2 - segment * 3;
      context.beginPath();
      context.moveTo(points[segment].x, points[segment].y);
      context.lineTo(points[segment + 1].x, points[segment + 1].y);
      context.stroke();
    }
    // Head and eye, at the front of the body.
    const head = points[0];
    context.fillStyle = PALETTE.eel;
    context.beginPath();
    context.arc(head.x, head.y, EEL.thickness * 0.95, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#ffffff';
    context.beginPath();
    context.arc(head.x + eel.dir * 4, head.y - 3, 3.4, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#1b1b1b';
    context.beginPath();
    context.arc(head.x + eel.dir * 5, head.y - 3, 1.8, 0, Math.PI * 2);
    context.fill();
    void elapsed;
  }

  function drawUrchin(urchin) {
    context.strokeStyle = PALETTE.urchin;
    context.lineWidth = 3;
    context.lineCap = 'round';
    for (let spike = 0; spike < 10; spike += 1) {
      const angle = urchin.rot + (spike / 10) * Math.PI * 2;
      context.beginPath();
      context.moveTo(
        urchin.x + Math.cos(angle) * URCHIN.radius * 0.5,
        urchin.y + Math.sin(angle) * URCHIN.radius * 0.5,
      );
      context.lineTo(
        urchin.x + Math.cos(angle) * (URCHIN.radius + 9),
        urchin.y + Math.sin(angle) * (URCHIN.radius + 9),
      );
      context.stroke();
    }
    context.fillStyle = '#5a189a';
    context.beginPath();
    context.arc(urchin.x, urchin.y, URCHIN.radius * 0.8, 0, Math.PI * 2);
    context.fill();
  }

  function drawDiver(player) {
    // Blink while invulnerable after a hit: hidden on every other tenth of a second.
    if (player.invulnerable !== 0 && Math.floor(player.invulnerable * 10) % 2 === 0) return;
    const face = player.face;
    const x = player.x;
    const y = player.y;
    // Lamp cone, shining ahead of the diver.
    context.fillStyle = 'rgba(255, 243, 176, 0.16)';
    context.beginPath();
    context.moveTo(x + face * 10, y - 6);
    context.lineTo(x + face * 95, y - 34);
    context.lineTo(x + face * 95, y + 22);
    context.closePath();
    context.fill();
    // Flippers, trailing behind.
    context.fillStyle = PALETTE.diverSuit;
    context.beginPath();
    context.moveTo(x - face * 12, y + 8);
    context.lineTo(x - face * 30, y + 2);
    context.lineTo(x - face * 30, y + 16);
    context.closePath();
    context.fill();
    // Air tank on the back.
    context.fillStyle = '#4fc3f7';
    context.beginPath();
    context.arc(x - face * 13, y - 4, 7, 0, Math.PI * 2);
    context.fill();
    // Body.
    context.fillStyle = PALETTE.diverSuit;
    context.beginPath();
    context.arc(x, y, PLAYER.radius, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.diver;
    context.beginPath();
    context.arc(x, y, PLAYER.radius * 0.62, 0, Math.PI * 2);
    context.fill();
    // Helmet with a dark visor, facing the swim direction.
    context.fillStyle = PALETTE.helmet;
    context.beginPath();
    context.arc(x + face * 7, y - 8, 8, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#12303f';
    context.beginPath();
    context.arc(x + face * 9, y - 8, 4.5, 0, Math.PI * 2);
    context.fill();
  }

  function drawField(state) {
    context.fillStyle = water;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    drawWeed(state.elapsed);
    context.fillStyle = PALETTE.sand;
    context.fillRect(0, FIELD.sandY, FIELD.width, FIELD.height - FIELD.sandY);
    context.fillStyle = PALETTE.sandDark;
    for (let ripple = 0; ripple < 5; ripple += 1) {
      const rx = 120 + ripple * 230;
      context.beginPath();
      context.ellipse(rx, FIELD.sandY + 26, 70, 7, 0, 0, Math.PI * 2);
      context.fill();
    }
    for (let index = 0; index < state.bubbles.length; index += 1) {
      const bubble = state.bubbles[index];
      if (!bubble.active) continue;
      context.strokeStyle = 'rgba(189, 224, 254, 0.55)';
      context.lineWidth = 1.5;
      context.beginPath();
      context.arc(bubble.x, bubble.y, bubble.size, 0, Math.PI * 2);
      context.stroke();
    }
    for (let index = 0; index < state.pearls.length; index += 1) {
      const pearl = state.pearls[index];
      if (pearl.active) drawPearl(pearl);
    }
    for (let index = 0; index < state.eels.length; index += 1) {
      const eel = state.eels[index];
      if (eel.active) drawEel(eel, state.elapsed);
    }
    for (let index = 0; index < state.urchins.length; index += 1) {
      const urchin = state.urchins[index];
      if (urchin.active) drawUrchin(urchin);
    }
    drawDiver(state.player);
    if (state.bannerTimer > 0 && state.banner !== '') {
      context.globalAlpha = Math.min(1, state.bannerTimer);
      text(state.banner, FIELD.width / 2, 300, 64, PALETTE.gold, 'center');
      context.globalAlpha = 1;
    }
  }

  function drawHud(state) {
    context.textBaseline = 'top';
    text(scoreLabel(state.score), 24, 18, 28, PALETTE.text, 'left');
    if (state.streak >= 2) {
      text(comboLabel(Math.min(state.streak, 5)), 24, 52, 20, PALETTE.gold, 'left');
    }
    text(waveLabel(state.wave), FIELD.width / 2, 18, 28, PALETTE.text, 'center');
    text(
      `${quotaLabel(state.collected)} / ${quotaFor(state.wave)}`,
      FIELD.width / 2, 52, 18, PALETTE.muted, 'center',
    );
    const firstHeart = FIELD.width - 24 - LIVES * (HEART_SIZE * 2 + HEART_GAP) + HEART_GAP;
    text('LIVES', firstHeart - 14, 18, 28, PALETTE.text, 'right');
    for (let life = 0; life < LIVES; life += 1) {
      drawHeart(
        firstHeart + life * (HEART_SIZE * 2 + HEART_GAP) + HEART_SIZE,
        34, HEART_SIZE,
        life < state.lives ? '#ff6b81' : 'rgba(255, 255, 255, 0.18)',
      );
    }
  }

  function drawPanel(title, lines, prompt) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, PANEL.width, height);
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 78, 48, PALETTE.text, 'center');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 22, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 40, 24, PALETTE.gold, 'center');
  }

  const TITLE_LINES = [
    'Catch the glowing pearls. Dodge the eels and urchins.',
    'Chains of pearls multiply your score — golden ones pay 50',
    'but stir up a surge of eels. Clear each wave to go deeper.',
    'Move with arrows or WASD, or hold the mouse to swim to it. Pause with P.',
    '',
  ];
  const PAUSED_LINES = ['The reef will wait for you.'];
  const OVER_LINES = ['', ''];

  /** Paint one frame: the reef, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawField(state);
    if (screen === SCREEN_TITLE) {
      TITLE_LINES[4] = bestLabel(best);
      drawPanel('GLIMMER REEF', TITLE_LINES, 'Press Space or click to dive in');
      return;
    }
    drawHud(state);
    if (screen === SCREEN_PAUSED) drawPanel('Paused', PAUSED_LINES, 'Press P to resume');
    else if (screen === SCREEN_OVER) {
      OVER_LINES[0] = finalLabel(state.score);
      OVER_LINES[1] = bestLabel(best);
      drawPanel('Game over', OVER_LINES, 'Press Space or click to dive again');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
