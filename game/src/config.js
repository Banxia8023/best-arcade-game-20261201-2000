// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, sandY: 664 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const PLAYER = {
  radius: 16,
  speed: 360,
  /** How fast velocity chases the wanted velocity (per second). */
  accel: 10,
  invulnerable: 1.5,
};

export const LIVES = 3;

/** Pearls drift down, swaying; catching one scores 10 times the combo. */
export const PEARL = {
  radius: 11,
  speed: 55,
  speedJitter: 25,
  sway: 26,
  interval: 1.1,
  points: 10,
};

/** A golden pearl is rare and rich, but catching one stirs up a surge of eels. */
export const GOLD = {
  radius: 14,
  interval: 22,
  points: 50,
  surgeEels: 3,
};

/** Eels swim across the reef in a sine wave; touching one costs a life. */
export const EEL = {
  length: 96,
  thickness: 11,
  speed: 125,
  speedPerWave: 15,
  interval: 2.4,
  intervalScale: 0.9,
  minInterval: 0.9,
  waveAmp: 26,
};

/** Urchins sink slowly, spikes out; touching one costs a life. */
export const URCHIN = {
  radius: 16,
  speed: 55,
  speedPerWave: 4,
  interval: 3.6,
};

/** Pearls to collect before the next wave, and the wave-clear bonus. */
export const WAVE = {
  quotaBase: 5,
  quotaPerWave: 2,
  clearBonus: 25,
  max: 12,
};

/** The combo multiplier caps here: five pearls in a row without a hit. */
export const COMBO_MAX = 5;

/** How many of each thing can exist at once; the pools are allocated once, at boot. */
export const POOL = { pearls: 24, eels: 16, urchins: 12, bubbles: 48 };

export const PALETTE = {
  backdrop: '#04141f',
  waterTop: '#0b3b52',
  waterMid: '#0a2f45',
  waterBottom: '#06202e',
  sand: '#c9a86a',
  sandDark: '#a8894f',
  weed: '#1f7a5c',
  weedDark: '#14604a',
  diver: '#ffd166',
  diverSuit: '#2ec4b6',
  helmet: '#eef1f5',
  lamp: '#fff3b0',
  pearl: '#f4f1de',
  gold: '#ffb703',
  eel: '#ff8c42',
  eelBelly: '#e76f51',
  urchin: '#7b2cbf',
  bubble: '#bde0fe',
  panel: '#0d2b3d',
  text: '#eef6f8',
  muted: '#9db8c4',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'glimmer-reef.best';
