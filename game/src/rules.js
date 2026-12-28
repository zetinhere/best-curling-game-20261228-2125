// Curling rules: counting an end, the hammer, and the free-guard zone.

import { SHEET, STONE_R } from './config.js';

export function distToButton(s) {
  return Math.hypot(s.x - SHEET.houseX, s.y - SHEET.centreY);
}

export function inHouse(s) {
  return s.live && distToButton(s) <= SHEET.houseR + STONE_R;
}

/** Stones in the house, closest first, each tagged with its distance. */
export function houseOrder(stones) {
  return stones
    .filter(inHouse)
    .map((s) => ({ stone: s, dist: distToButton(s) }))
    .sort((a, b) => a.dist - b.dist);
}

/**
 * Count the end: the team with the closest stone scores one for every stone
 * nearer the button than the other team's best. Nobody in the house is a
 * blank end. Returns { scorer: 0|1|-1, points, counting: [stoneIds] }.
 */
export function countEnd(stones) {
  const order = houseOrder(stones);
  if (order.length === 0) return { scorer: -1, points: 0, counting: [] };
  const scorer = order[0].stone.team;
  const counting = [];
  for (const entry of order) {
    if (entry.stone.team !== scorer) break;
    counting.push(entry.stone.id);
  }
  return { scorer, points: counting.length, counting };
}

/** Who is lying shot right now, and by how much — for the live readout. */
export function lyingShot(stones) {
  const order = houseOrder(stones);
  if (order.length === 0) return null;
  const best = order[0];
  const rival = order.find((e) => e.stone.team !== best.stone.team);
  return {
    team: best.stone.team,
    count: countEnd(stones).points,
    margin: rival ? rival.dist - best.dist : Infinity,
  };
}

/**
 * Free-guard zone: until the fifth stone of the end, a guard sitting between
 * the hog line and the house may not be removed by the other team. Returns
 * true when the shot that just finished broke the rule and must be replayed
 * from the snapshot taken before it.
 */
export function freeGuardViolation(before, after, throwingTeam, stonesThrown) {
  if (stonesThrown >= 4) return false;
  const afterById = new Map(after.map((s) => [s.id, s]));
  for (const s of before) {
    if (!s.live || s.team === throwingTeam) continue;
    const inZone = s.x > SHEET.hogX && s.x < SHEET.houseX - SHEET.houseR &&
      Math.abs(s.y - SHEET.centreY) < SHEET.houseR + STONE_R;
    if (!inZone || inHouse(s)) continue;
    const now = afterById.get(s.id);
    if (!now || !now.live) return true;
  }
  return false;
}

/** Hammer for the next end: the team that did not score; blank keeps it. */
export function nextHammer(count, hammer) {
  if (count.scorer === -1) return hammer;
  return 1 - count.scorer;
}

/** A short, honest valuation of a position, from `team`'s point of view. */
export function positionValue(stones, team, stonesLeftMine, stonesLeftTheirs) {
  const count = countEnd(stones);
  let value = 0;
  if (count.scorer === team) value += 3.2 + count.points * 2.4;
  else if (count.scorer !== -1) value -= 3.2 + count.points * 2.4;
  for (const s of stones) {
    if (!s.live) continue;
    const d = distToButton(s);
    const mine = s.team === team;
    if (d <= SHEET.houseR + STONE_R) {
      // Buried behind cover is worth more than sitting open.
      const covered = stones.some((o) => o.live && o.id !== s.id &&
        o.x < s.x - 20 && Math.abs(o.y - s.y) < 34 && o.x > SHEET.hogX);
      value += (mine ? 1 : -1) * (1.5 - d / (SHEET.houseR * 1.6)) * (covered ? 1.35 : 1);
    } else if (s.x > SHEET.hogX && s.x < SHEET.houseX - SHEET.houseR &&
      Math.abs(s.y - SHEET.centreY) < 70) {
      value += mine ? 0.55 : -0.55; // a guard on the centre line
    }
  }
  value += (stonesLeftMine - stonesLeftTheirs) * 0.12;
  return value;
}
