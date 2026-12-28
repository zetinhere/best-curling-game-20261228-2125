// Screenshot scenes (?shot=cover|aim|sweep|score). Each scene is built by
// playing real deliveries through the same physics the match uses, then
// freezing mid-action — so every frame is the game itself, mid-bonspiel.

import { SHEET } from './config.js';
import { makeStone, simulateShot, stepStones } from './physics.js';
import { countEnd, lyingShot } from './rules.js';

function aimAt(yOffset) {
  return Math.atan2(yOffset, SHEET.houseX + 40 - SHEET.hackX);
}

/** Play one full delivery and keep the stones it leaves behind. */
function throwStone(g, team, yOffset, weight, turn) {
  const sim = simulateShot(g.stones, team, aimAt(yOffset), weight, turn);
  g.stones = sim.stones.filter((s) => s.live);
  g.thrown[team] += 1;
}

/** Deliver a stone and freeze it mid-slide, brushes working, trail polished. */
function frozenSlide(g, team, yOffset, weight, turn, seconds) {
  const stone = makeStone(team, SHEET.hackX, SHEET.centreY);
  stone.delivered = true;
  const aim = aimAt(yOffset);
  stone.vx = Math.cos(aim) * weight;
  stone.vy = Math.sin(aim) * weight;
  stone.spin = turn;
  g.stones.push(stone);
  g.thrown[team] += 1;
  const steps = Math.round(seconds * 60);
  for (let i = 0; i < steps; i++) {
    stepStones(g.stones, 1 / 60, { active: true, stoneId: stone.id });
    const sp = Math.hypot(stone.vx, stone.vy) || 1;
    if (i % 2 === 0) {
      g.brushTrail.push({
        x: stone.x + (stone.vx / sp) * 30,
        y: stone.y + (stone.vy / sp) * 30,
        angle: Math.atan2(stone.vy, stone.vx),
        age: (steps - i) / 60 * 0.55,
      });
    }
  }
  g.slidingStone = stone;
  g.sweepActive = true;
  g.phase = 'slide';
  g.turnTeam = team;
  return stone;
}

function baseMatch(g, api, end, scores, endScores, hammer) {
  api.newMatch();
  g.end = end;
  g.scores = scores;
  g.endScores = endScores;
  g.hammer = hammer;
  g.time = 2.35;
  api.startEnd();
}

/** A busy fourth end: guards up, house filling, Ember sweeping a draw in. */
function coverScene(g, api) {
  baseMatch(g, api, 4, [4, 3], [[2, 0, 2], [0, 2, 1]], 0);
  throwStone(g, 1, -34, 240, 0.6);   // Glacier guard
  throwStone(g, 0, -20, 301, -0.8);  // Ember draw behind it
  throwStone(g, 1, 26, 294, 0.8);    // Glacier draw
  throwStone(g, 0, 10, 248, -0.5);   // Ember centre guard
  throwStone(g, 1, -8, 324, 0.5);    // Glacier freeze attempt
  throwStone(g, 0, 34, 289, -1);     // Ember draw, wing
  throwStone(g, 1, -16, 428, 0.35);  // Glacier takeout weight
  throwStone(g, 0, -38, 307, 0.9);   // Ember draw back in
  throwStone(g, 1, 48, 254, -0.6);   // Glacier corner guard
  throwStone(g, 0, 4, 316, -0.4);    // Ember hit-and-roll
  frozenSlide(g, 1, -24, 332, 0.75, 1.62); // Glacier sweeping hard
  g.lying = lyingShot(g.stones);
  api.say('HURRY HARD! Glacier sweeping the draw…', 'Hold SPACE to sweep: farther, straighter, home.');
}

/** Ember lining up the takeout: broom target, bending preview, weight set. */
function aimScene(g, api) {
  baseMatch(g, api, 2, [2, 0], [[2], [0]], 1);
  throwStone(g, 0, -28, 244, 0.6);
  throwStone(g, 1, -14, 299, -0.7);
  throwStone(g, 0, 30, 292, 0.9);
  throwStone(g, 1, 6, 310, -0.5);
  throwStone(g, 0, -44, 258, -0.8);
  g.turnTeam = 1;
  g.phase = 'aim';
  g.call = 'takeout';
  g.weight = 438;
  g.turn = -0.75;
  g.aimY = SHEET.centreY - 12;
  g.preview = simulateShot(g.stones, 1, aimAt(-12), g.weight, g.turn).path;
  g.lying = lyingShot(g.stones);
  api.say('TAKEOUT called — Ember lies shot.', 'Mouse aims the broom, Q/E sets the turn, hold SPACE for weight.');
}

/** The deciding end, tied, Ember's last stone sweeping toward the button. */
function sweepScene(g, api) {
  baseMatch(g, api, 6, [5, 5], [[2, 0, 1, 0, 2], [0, 2, 0, 3, 0]], 0);
  throwStone(g, 1, 18, 246, -0.6);
  throwStone(g, 0, -26, 300, 0.8);
  throwStone(g, 1, -6, 318, 0.4);
  throwStone(g, 0, 38, 290, -0.9);
  throwStone(g, 1, -40, 296, -0.8);
  throwStone(g, 0, 8, 432, 0.3);     // Ember takeout
  throwStone(g, 1, 30, 306, 0.7);
  throwStone(g, 0, -16, 252, 0.5);   // Ember guard
  throwStone(g, 1, -2, 338, -0.35);
  frozenSlide(g, 0, -30, 318, -0.85, 2.05);
  g.lying = lyingShot(g.stones);
  api.say('Last end, tied 5–5 — SWEEP! SWEEP!', 'The hammer stone is curling for the button…');
}

/** The count: three Ember stones closer than Glacier's best. */
function scoreScene(g, api) {
  baseMatch(g, api, 5, [4, 4], [[2, 0, 1, 1], [0, 2, 0, 2]], 1);
  throwStone(g, 0, -30, 246, 0.6);
  throwStone(g, 1, 22, 297, -0.8);
  throwStone(g, 0, -12, 303, -0.6);
  throwStone(g, 1, -38, 290, 0.9);
  throwStone(g, 0, 16, 312, 0.45);
  throwStone(g, 1, 44, 262, -0.5);
  throwStone(g, 0, -4, 296, 0.75);
  throwStone(g, 1, 2, 436, -0.3);
  throwStone(g, 0, 28, 288, -1);
  throwStone(g, 1, -22, 304, 0.65);
  throwStone(g, 0, -18, 318, -0.45);
  const count = countEnd(g.stones);
  g.lastCount = count;
  g.countingIds = count.counting;
  if (count.scorer !== -1) g.scores[count.scorer] += count.points;
  g.endScores[0][4] = count.scorer === 0 ? count.points : 0;
  g.endScores[1][4] = count.scorer === 1 ? count.points : 0;
  g.hammer = count.scorer === -1 ? g.hammer : 1 - count.scorer;
  g.phase = 'counted';
  g.screen = 'endSummary';
  g.lying = lyingShot(g.stones);
  api.say('The house is counted.', 'Closest stone scores — every stone nearer than their best.');
}

export function stageShot(name, g, api) {
  if (name === 'aim') aimScene(g, api);
  else if (name === 'sweep') sweepScene(g, api);
  else if (name === 'score') scoreScene(g, api);
  else coverScene(g, api);
  g.paused = false;
}
