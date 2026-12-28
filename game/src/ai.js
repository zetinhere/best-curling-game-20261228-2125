// The Glacier skip: searches real simulated deliveries — draws, guards,
// freezes and takeouts all fall out of valuing the position each shot leaves.

import { DIFFICULTY, SHEET, WEIGHT } from './config.js';
import { simulateShot } from './physics.js';
import { positionValue } from './rules.js';

function gauss(rng) {
  return (rng() + rng() + rng() - 1.5) / 1.5;
}

/**
 * Choose a delivery for `team`. Candidates fan across aim, weight and turn;
 * each is played out on the real physics and scored by positionValue, with a
 * small taste for the shot the situation calls for. Difficulty then adds
 * execution error, so Club misses like a club player and Champion rarely does.
 */
export function chooseShot(stones, team, stonesLeftMine, stonesLeftTheirs, level, rng = Math.random) {
  const cfg = DIFFICULTY[level] || DIFFICULTY.pro;
  const baseAim = Math.atan2(SHEET.centreY - SHEET.centreY, SHEET.houseX - SHEET.hackX);
  let best = null;
  const turns = [-1, -0.55, 0.55, 1];
  const perTurn = Math.max(8, Math.floor(cfg.candidates / turns.length));
  for (const turn of turns) {
    for (let i = 0; i < perTurn; i++) {
      // Aim at points across the house and its approaches, not just the button.
      const targetY = SHEET.centreY + (rng() + rng() - 1) * 125;
      const targetX = SHEET.houseX + (rng() * 2 - 1) * 75;
      const aim = Math.atan2(targetY - SHEET.centreY, targetX - SHEET.hackX) +
        (rng() * 2 - 1) * 0.006;
      // Weight bands: guards and draws often, hits when the house is busy.
      const roll = rng();
      const weight = roll < 0.22 ? 212 + rng() * 62
        : roll < 0.78 ? 276 + rng() * 56
        : 340 + rng() * 180;
      const sim = simulateShot(stones, team, aim, weight, turn);
      let value = positionValue(sim.stones, team, stonesLeftMine - 1, stonesLeftTheirs);
      // A shooter that stays in play is worth more than one that rolls out,
      // unless it took an opponent stone with it.
      const removedTheirs = stones.filter((s) => s.live && s.team !== team).length -
        sim.stones.filter((s) => s.live && s.team !== team).length;
      if (sim.stone.live) value += 0.45;
      else if (removedTheirs === 0) value -= 0.9;
      // Last stone with the hammer: a draw for the win outranks everything.
      if (stonesLeftMine === 1 && stonesLeftTheirs === 0) value *= 1.6;
      value += rng() * 0.08; // break ties like a human would
      if (!best || value > best.value) best = { aim, weight, turn, value };
    }
  }
  void baseAim;
  return {
    aim: best.aim + gauss(rng) * cfg.aimError,
    weight: Math.min(WEIGHT.max, Math.max(WEIGHT.min, best.weight + gauss(rng) * cfg.weightError)),
    turn: best.turn,
    value: best.value,
  };
}

/** Should the sweepers work? Yes when the stone looks light for the house. */
export function aiShouldSweep(stone) {
  const sp = Math.hypot(stone.vx, stone.vy);
  const toHouse = SHEET.houseX - SHEET.houseR - stone.x;
  if (toHouse <= 0) return sp < 95;
  // Projected stopping point on unswept ice.
  const stopIn = (sp * sp) / (2 * 62);
  return stopIn < toHouse + 60 && sp > 30;
}
