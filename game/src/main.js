// Aurora Curling Club — match flow, input and the game loop.
// Ember (you) vs Glacier (the AI skip), or two players sharing the hack.

import { SHEET, SHOT_CALLS, STAGE, STONES_PER_END, TEAMS, WEIGHT } from './config.js';
import { anyMoving, cloneStones, makeStone, simulateShot, speedOf, stepStones, stoneOutOfPlay } from './physics.js';
import { countEnd, freeGuardViolation, inHouse, lyingShot, nextHammer } from './rules.js';
import { aiShouldSweep, chooseShot } from './ai.js';
import { drawGame } from './render.js';
import * as sound from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const g = {
  screen: 'menu', mode: 'ai', difficulty: 'pro', endsTotal: 6,
  end: 1, hammer: 0, scores: [0, 0], endScores: [[], []],
  stones: [], thrown: [0, 0], turnTeam: 1,
  phase: 'aim', aimY: SHEET.centreY, weight: 296, turn: 1, call: 'draw',
  charging: false, chargeDir: 1, preview: null,
  slidingStone: null, sweepActive: false, brushTrail: [], particles: [],
  message: 'Welcome to the Aurora Curling Club!', subMessage: 'Pick a match and slide out.',
  lying: null, lastCount: null, countingIds: [], buttons: [],
  stats: { takeouts: [0, 0], inHouse: [0, 0], sweeps: 0 },
  time: 0, paused: false, aiTimer: 0, settleTimer: 0, modeLabel: 'VS AI · PRO',
  beforeShot: null, shotTeam: 0, sweepHeld: false, swishTimer: 0,
};

function isHuman(team) {
  return g.mode === '2p' || team === 0;
}

function say(message, sub = '') {
  g.message = message;
  g.subMessage = sub;
  if (statusEl) statusEl.textContent = message;
}

function refreshModeLabel() {
  g.modeLabel = g.mode === '2p' ? 'TWO PLAYERS' : `VS AI · ${g.difficulty.toUpperCase()}`;
}

export function newMatch() {
  g.scores = [0, 0];
  g.endScores = [[], []];
  g.end = 1;
  g.hammer = 0;
  g.stats = { takeouts: [0, 0], inHouse: [0, 0], sweeps: 0 };
  g.screen = 'play';
  refreshModeLabel();
  startEnd();
  say('Ember wins the coin toss and takes the hammer 🔨', 'Glacier throws first. Draw, guard, or come out swinging?');
}

export function startEnd() {
  g.stones = [];
  g.thrown = [0, 0];
  g.brushTrail = [];
  g.particles = [];
  g.countingIds = [];
  g.lastCount = null;
  g.turnTeam = 1 - g.hammer;
  beginTurn();
}

function beginTurn() {
  g.lying = lyingShot(g.stones);
  g.sweepActive = false;
  g.slidingStone = null;
  g.charging = false;
  if (g.thrown[0] >= STONES_PER_END && g.thrown[1] >= STONES_PER_END) {
    finishEnd();
    return;
  }
  if (isHuman(g.turnTeam)) {
    g.phase = 'aim';
    const call = SHOT_CALLS.find((c) => c.id === g.call) || SHOT_CALLS[1];
    g.weight = call.weight;
    const last = g.thrown[g.turnTeam] === STONES_PER_END - 1;
    say(
      last && g.hammer === g.turnTeam
        ? `Last stone, hammer in hand, ${TEAMS[g.turnTeam].name}!`
        : `${TEAMS[g.turnTeam].name} to throw — stone ${g.thrown[g.turnTeam] + 1} of 8`,
      `${call.label}: ${call.hint}. Aim with the mouse, hold SPACE for weight.`,
    );
  } else {
    g.phase = 'aiThink';
    g.aiTimer = 1.15;
    say('The Glacier skip studies the house…', 'Reading the ice, weighing draw against takeout.');
  }
}

export function deliver(team, aimAngle, weight, turn) {
  g.beforeShot = cloneStones(g.stones);
  g.shotTeam = team;
  const stone = makeStone(team, SHEET.hackX, SHEET.centreY);
  stone.delivered = true;
  stone.vx = Math.cos(aimAngle) * weight;
  stone.vy = Math.sin(aimAngle) * weight;
  stone.spin = turn;
  g.stones.push(stone);
  g.slidingStone = stone;
  g.thrown[team] += 1;
  g.phase = 'slide';
  g.charging = false;
  sound.releaseWhoosh();
  const zone = WEIGHT.zones.find((z) => weight <= z.to);
  say(`${TEAMS[team].name} delivers — ${zone ? zone.name : 'PEEL'} weight!`,
    isHuman(team) ? 'Hold SPACE or the mouse to sweep it farther and straighter!' : 'Glacier sweepers at the ready…');
  return stone;
}

function burst(x, y, colour, n = 14) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 30 + Math.random() * 110;
    g.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 24,
      r: 1.6 + Math.random() * 2.6, age: 0, life: 0.45 + Math.random() * 0.4, colour,
    });
  }
}

function settleShot() {
  const team = g.shotTeam;
  const beforeIds = new Map((g.beforeShot || []).map((s) => [s.id, s]));
  // Stones out of play leave the sheet.
  let removedOpponent = 0;
  let removedMine = 0;
  for (const s of g.stones) {
    if (s.live && stoneOutOfPlay(s)) {
      s.live = false;
      burst(s.x, s.y, 'rgba(186,230,253,0.9)', 8);
      if (s.id !== g.slidingStone?.id) {
        if (s.team !== team) removedOpponent++;
        else removedMine++;
      }
    }
  }
  g.stats.takeouts[team] += removedOpponent;
  const thrownTotal = g.thrown[0] + g.thrown[1];
  if (freeGuardViolation(g.beforeShot || [], g.stones, team, thrownTotal - 1)) {
    // Restore the sheet, remove the offending stone, pass the turn.
    g.stones = (g.beforeShot || []).map((s) => ({ ...s }));
    say('Free-guard violation! The guard is restored.', 'No removing centre guards before the fifth stone.');
    sound.countChime(false);
  } else if (removedOpponent >= 2) {
    say(`Double takeout for ${TEAMS[team].name}! 💥`, 'Two Glacier stones gone in one thunderclap.');
  } else if (removedOpponent === 1) {
    say(`Takeout! ${TEAMS[team].name} removes one.`, removedMine ? 'The shooter rolled out too — a trade.' : 'And the shooter stays. Textbook.');
  } else if (g.slidingStone && !g.slidingStone.live) {
    say('That one slid through — too much weight.', 'Ease off the charge, or sweep less.');
  } else if (g.slidingStone && inHouse(g.slidingStone)) {
    const lying = lyingShot(g.stones);
    say(lying && lying.team === team ? `Drawn in! ${TEAMS[team].name} lies ${lying.count}.` : 'In the house, but not counting — yet.',
      'Guard it, freeze to it, or hunt the shot stone.');
  } else if (g.slidingStone && g.slidingStone.x > SHEET.hogX && g.slidingStone.x < SHEET.houseX - SHEET.houseR) {
    say('A guard stands in front of the house.', 'It shields everything behind it.');
  }
  void beforeIds;
  g.sweepActive = false;
  g.slidingStone = null;
  g.turnTeam = 1 - team;
  beginTurn();
}

function finishEnd() {
  const count = countEnd(g.stones);
  g.lastCount = count;
  g.countingIds = count.counting;
  g.endScores[0][g.end - 1] = count.scorer === 0 ? count.points : 0;
  g.endScores[1][g.end - 1] = count.scorer === 1 ? count.points : 0;
  if (count.scorer !== -1) g.scores[count.scorer] += count.points;
  g.stats.inHouse[0] += g.stones.filter((s) => s.live && s.team === 0 && inHouse(s)).length;
  g.stats.inHouse[1] += g.stones.filter((s) => s.live && s.team === 1 && inHouse(s)).length;
  g.hammer = nextHammer(count, g.hammer);
  g.phase = 'counted';
  g.screen = 'endSummary';
  sound.countChime(count.scorer === 0);
  if (count.scorer !== -1) burst(SHEET.houseX, SHEET.centreY, TEAMS[count.scorer].handle, 42);
  say(count.scorer === -1 ? 'Blank end — hammer stays put.' : `${TEAMS[count.scorer].name} counts ${count.points}!`,
    `Score: Ember ${g.scores[0]} — ${g.scores[1]} Glacier.`);
}

function nextEnd() {
  if (g.end >= g.endsTotal) {
    if (g.scores[0] === g.scores[1]) {
      g.endsTotal += 1;
      g.end += 1;
      g.screen = 'play';
      startEnd();
      say('Tied! An extra end decides the bonspiel.', 'Hammer to the team that did not score last.');
      return;
    }
    g.screen = 'matchOver';
    sound.countChime(g.scores[0] > g.scores[1]);
    return;
  }
  g.end += 1;
  g.screen = 'play';
  startEnd();
  say(`End ${g.end} — ${TEAMS[g.hammer].name} holds the hammer 🔨`,
    `${TEAMS[g.turnTeam].name} throws first.`);
}

function updateSlide(dt) {
  const stone = g.slidingStone;
  const humanSweep = stone && isHuman(stone.team) && g.sweepHeld;
  const aiSweep = stone && !isHuman(stone.team) && aiShouldSweep(stone);
  g.sweepActive = Boolean(stone && speedOf(stone) > 26 && (humanSweep || aiSweep));
  if (g.sweepActive) {
    g.stats.sweeps += dt;
    g.swishTimer -= dt;
    if (g.swishTimer <= 0) { sound.swish(); g.swishTimer = 0.34; }
    const sp = speedOf(stone) || 1;
    g.brushTrail.push({
      x: stone.x + (stone.vx / sp) * 30, y: stone.y + (stone.vy / sp) * 30,
      angle: Math.atan2(stone.vy, stone.vx), age: 0,
    });
    if (g.brushTrail.length > 260) g.brushTrail.splice(0, g.brushTrail.length - 260);
  }
  const events = stepStones(g.stones, dt, g.sweepActive ? { active: true, stoneId: stone.id } : null);
  for (const e of events) {
    sound.clack(e.impact);
    burst((e.a.x + e.b.x) / 2, (e.a.y + e.b.y) / 2, 'rgba(224,242,254,0.95)', Math.min(18, 5 + e.impact / 22));
    if (e.impact > 190) say('CRACK! Granite on granite! 💥', g.subMessage);
  }
  const fastest = Math.max(0, ...g.stones.filter((s) => s.live).map(speedOf));
  sound.setRumble(fastest);
  if (!anyMoving(g.stones)) {
    sound.setRumble(0);
    g.phase = 'settle';
    g.settleTimer = 0.55;
  }
}

function update(dt) {
  g.time += dt;
  for (const p of g.brushTrail) p.age += dt;
  g.brushTrail = g.brushTrail.filter((p) => p.age < 7);
  for (const p of g.particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 190 * dt;
  }
  g.particles = g.particles.filter((p) => p.age < p.life);
  for (const s of g.stones) if (!s.live && s.fade > 0) s.fade = Math.max(0, s.fade - dt * 1.6);
  if (g.paused || g.screen !== 'play') return;

  if (g.phase === 'aim' || g.phase === 'charge') {
    if (g.charging) {
      g.weight += g.chargeDir * dt * 330;
      if (g.weight >= WEIGHT.max) { g.weight = WEIGHT.max; g.chargeDir = -1; }
      if (g.weight <= WEIGHT.min) { g.weight = WEIGHT.min; g.chargeDir = 1; }
    }
    const aim = Math.atan2(g.aimY - SHEET.centreY, SHEET.houseX + 40 - SHEET.hackX);
    g.preview = simulateShot(g.stones, g.turnTeam, aim, g.weight, g.turn).path;
  } else if (g.phase === 'aiThink') {
    g.aiTimer -= dt;
    if (g.aiTimer <= 0) {
      const shot = chooseShot(
        g.stones, g.turnTeam,
        STONES_PER_END - g.thrown[g.turnTeam],
        STONES_PER_END - g.thrown[1 - g.turnTeam],
        g.difficulty,
      );
      g.aimY = SHEET.centreY + Math.tan(shot.aim) * (SHEET.houseX + 40 - SHEET.hackX);
      g.weight = shot.weight;
      g.turn = shot.turn;
      deliver(g.turnTeam, shot.aim, shot.weight, shot.turn);
    }
  } else if (g.phase === 'slide') {
    updateSlide(dt);
  } else if (g.phase === 'settle') {
    g.settleTimer -= dt;
    if (g.settleTimer <= 0) settleShot();
  }
  g.lying = lyingShot(g.stones);
}

function setCall(id) {
  const call = SHOT_CALLS.find((c) => c.id === id);
  if (!call) return;
  g.call = id;
  g.weight = call.weight;
  say(`${call.label} called.`, `${call.hint}. Weight preset — hold SPACE to adjust it live.`);
  sound.click();
}

function handleButton(id) {
  sound.initAudio();
  if (id.startsWith('mode:')) { g.mode = id.slice(5); refreshModeLabel(); }
  else if (id.startsWith('diff:')) { g.difficulty = id.slice(5); refreshModeLabel(); }
  else if (id.startsWith('ends:')) { g.endsTotal = Number(id.slice(5)); }
  else if (id.startsWith('call:')) { if (g.phase === 'aim') setCall(id.slice(5)); return; }
  else if (id === 'start' || id === 'rematch') { newMatch(); return; }
  else if (id === 'menu') { g.screen = 'menu'; return; }
  else if (id === 'nextEnd') { nextEnd(); return; }
  sound.click();
}

// ---- input ---------------------------------------------------------------
function toStage(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) / rect.width * STAGE.width,
    y: (event.clientY - rect.top) / rect.height * STAGE.height,
  };
}

canvas.addEventListener('pointermove', (event) => {
  const p = toStage(event);
  if (g.screen === 'play' && g.phase === 'aim' && isHuman(g.turnTeam)) {
    g.aimY = Math.max(SHEET.top + 24, Math.min(SHEET.bottom - 24, p.y));
  }
});

canvas.addEventListener('pointerdown', (event) => {
  sound.initAudio();
  const p = toStage(event);
  const button = g.buttons.find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  if (button) { handleButton(button.id); return; }
  if (g.screen !== 'play') return;
  if (g.phase === 'aim' && isHuman(g.turnTeam)) {
    g.charging = true;
    g.phase = 'charge';
    g.chargeDir = 1;
  } else if (g.phase === 'slide') {
    g.sweepHeld = true;
  }
});

window.addEventListener('pointerup', () => {
  g.sweepHeld = false;
  if (g.screen === 'play' && g.phase === 'charge' && g.charging) {
    const aim = Math.atan2(g.aimY - SHEET.centreY, SHEET.houseX + 40 - SHEET.hackX);
    deliver(g.turnTeam, aim, g.weight, g.turn);
  }
});

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === ' ') event.preventDefault();
  sound.initAudio();
  if (key === 'p') { g.paused = !g.paused; return; }
  if (key === 'm') { say(sound.toggleMute() ? 'Sound off.' : 'Sound on.'); return; }
  if (g.screen === 'menu' && (key === 'enter' || key === ' ')) { newMatch(); return; }
  if (g.screen === 'endSummary' && (key === 'enter' || key === ' ')) { nextEnd(); return; }
  if (g.screen !== 'play' || g.paused) return;
  if (g.phase === 'aim' && isHuman(g.turnTeam)) {
    if (key === 'arrowleft' || key === 'a') g.aimY = Math.max(SHEET.top + 24, g.aimY - 4);
    if (key === 'arrowright' || key === 'd') g.aimY = Math.min(SHEET.bottom - 24, g.aimY + 4);
    if (key === 'arrowup' || key === 'w') g.aimY = Math.max(SHEET.top + 24, g.aimY - 4);
    if (key === 'arrowdown' || key === 's') g.aimY = Math.min(SHEET.bottom - 24, g.aimY + 4);
    if (key === 'q') g.turn = Math.max(-1, g.turn - 0.25);
    if (key === 'e') g.turn = Math.min(1, g.turn + 0.25);
    const callIndex = ['1', '2', '3', '4'].indexOf(key);
    if (callIndex >= 0) setCall(SHOT_CALLS[callIndex].id);
    if (key === ' ' && !event.repeat) {
      g.charging = true;
      g.phase = 'charge';
      g.chargeDir = 1;
    }
  } else if (g.phase === 'slide' && key === ' ') {
    g.sweepHeld = true;
  }
});

window.addEventListener('keyup', (event) => {
  if (event.key !== ' ') return;
  g.sweepHeld = false;
  if (g.screen === 'play' && g.phase === 'charge' && g.charging) {
    const aim = Math.atan2(g.aimY - SHEET.centreY, SHEET.houseX + 40 - SHEET.hackX);
    deliver(g.turnTeam, aim, g.weight, g.turn);
  }
});

// ---- stage sizing and loop ------------------------------------------------
function resize() {
  const scale = Math.min(window.innerWidth / STAGE.width, window.innerHeight / STAGE.height);
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(STAGE.width * scale * dpr);
  canvas.height = Math.round(STAGE.height * scale * dpr);
  canvas.style.width = `${STAGE.width * scale}px`;
  canvas.style.height = `${STAGE.height * scale}px`;
}
window.addEventListener('resize', resize);
resize();

// Screenshot scenes (?shot=cover|aim|sweep|score) stage real positions by
// playing deliveries through the same physics, then freeze the frame.
const shotName = new URLSearchParams(window.location.search).get('shot');
if (shotName) {
  stageShot(shotName, g, { newMatch, startEnd, deliver, say });
  g.paused = false;
  drawGame(ctx, g);
} else {
  startEnd();
  g.screen = 'menu';
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shotName) update(dt);
  const scaleX = canvas.width / STAGE.width;
  const scaleY = canvas.height / STAGE.height;
  ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
  drawGame(ctx, g);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

export { g };
