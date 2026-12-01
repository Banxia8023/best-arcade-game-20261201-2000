// Tiny WebAudio sound effects, synthesized on the spot: no audio files to ship. The context
// is created on the first user gesture (browsers block sound before one); every call is guarded,
// so a game with sound off or blocked still plays silently.
let context = null;

function audio() {
  if (context !== null) return context;
  try {
    const AudioContext = window.AudioContext ?? window.webkitAudioContext;
    if (!AudioContext) return null;
    context = new AudioContext();
  } catch {
    return null;
  }
  return context;
}

function tone(when, frequency, duration, type, gain) {
  const ctx = audio();
  if (ctx === null) return;
  try {
    const oscillator = ctx.createOscillator();
    const envelope = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    envelope.gain.setValueAtTime(0.0001, when);
    envelope.gain.exponentialRampToValueAtTime(gain, when + 0.015);
    envelope.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    oscillator.connect(envelope);
    envelope.connect(ctx.destination);
    oscillator.start(when);
    oscillator.stop(when + duration + 0.05);
  } catch {
    // Sound is garnish: never let it break the game.
  }
}

function resume() {
  const ctx = audio();
  if (ctx !== null && ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
}

export function createAudio() {
  return {
    /** Call from a user gesture so the browser lets sound start. */
    unlock() {
      resume();
    },
    /** Two bright notes up: a pearl caught. Higher with the combo. */
    catch(combo) {
      const ctx = audio();
      if (ctx === null) return;
      resume();
      const base = 620 + Math.min(combo, 5) * 60;
      const now = ctx.currentTime;
      tone(now, base, 0.12, 'sine', 0.12);
      tone(now + 0.07, base * 1.335, 0.16, 'sine', 0.1);
    },
    /** A golden arpeggio: a golden pearl caught. */
    gold() {
      const ctx = audio();
      if (ctx === null) return;
      resume();
      const now = ctx.currentTime;
      [523, 659, 784, 1047].forEach((frequency, index) => {
        tone(now + index * 0.07, frequency, 0.18, 'triangle', 0.1);
      });
    },
    /** A low buzz: the diver is hit. */
    hit() {
      const ctx = audio();
      if (ctx === null) return;
      resume();
      const now = ctx.currentTime;
      tone(now, 130, 0.28, 'sawtooth', 0.14);
      tone(now + 0.05, 98, 0.3, 'sawtooth', 0.1);
    },
    /** A rising chime: the wave is cleared. */
    wave() {
      const ctx = audio();
      if (ctx === null) return;
      resume();
      const now = ctx.currentTime;
      [392, 523, 659].forEach((frequency, index) => {
        tone(now + index * 0.09, frequency, 0.22, 'triangle', 0.1);
      });
    },
    /** A soft click for starting and restarting. */
    click() {
      const ctx = audio();
      if (ctx === null) return;
      resume();
      tone(ctx.currentTime, 440, 0.08, 'sine', 0.08);
    },
  };
}
