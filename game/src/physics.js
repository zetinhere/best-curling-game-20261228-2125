// Stone physics: friction, curl from the turn, sweeping, and collisions.
// Pure functions over plain stone objects so the AI and the aim preview can
// simulate the exact same ice the player plays on.

import { ICE, SHEET, STONE_R } from './config.js';

let nextId = 1;

export function makeStone(team, x, y) {
  return {
    id: nextId++, team, x, y, vx: 0, vy: 0,
    spin: 0, angle: Math.random() * Math.PI * 2,
    live: true, moving: false, touched: false, delivered: false,
    fade: 1,
  };
}

export function cloneStones(stones) {
  return stones.map((s) => ({ ...s }));
}

export function speedOf(s) {
  return Math.hypot(s.vx, s.vy);
}

export function anyMoving(stones) {
  return stones.some((s) => s.live && speedOf(s) > ICE.stopSpeed);
}

/**
 * Advance every live stone by dt seconds.
 * sweep = { active, stoneId } — brushing ahead of that stone cuts friction
 * and holds its line straighter, exactly what sweeping does on real ice.
 * Returns collision events [{ a, b, impact }] for sound and commentary.
 */
export function stepStones(stones, dt, sweep = null) {
  const events = [];
  const sub = Math.max(1, Math.ceil(dt / (1 / 240)));
  const h = dt / sub;
  for (let i = 0; i < sub; i++) {
    for (const s of stones) {
      if (!s.live) continue;
      const sp = speedOf(s);
      if (sp <= 0) continue;
      const swept = sweep && sweep.active && sweep.stoneId === s.id;
      // Curl grows as the stone slows: the turn bites late in the slide.
      const curlAccel = s.spin * ICE.curl * (swept ? 0.35 : 1) *
        Math.min(1, 190 / Math.max(sp, 40));
      const ux = s.vx / sp, uy = s.vy / sp;
      s.vx += -uy * curlAccel * h;
      s.vy += ux * curlAccel * h;
      const fric = swept ? ICE.sweptFriction : ICE.friction;
      const ns = Math.max(0, sp - fric * h);
      if (ns < ICE.stopSpeed && sp < 26) { s.vx = 0; s.vy = 0; }
      else { const k = ns / Math.max(sp, 0.001); s.vx *= k; s.vy *= k; }
      s.x += s.vx * h;
      s.y += s.vy * h;
      s.angle += s.spin * h * 1.6;
      s.moving = speedOf(s) > ICE.stopSpeed;
    }
    collide(stones, events);
  }
  return events;
}

function collide(stones, events) {
  for (let i = 0; i < stones.length; i++) {
    const a = stones[i];
    if (!a.live) continue;
    for (let j = i + 1; j < stones.length; j++) {
      const b = stones[j];
      if (!b.live) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const d2 = dx * dx + dy * dy;
      const min = STONE_R * 2;
      if (d2 >= min * min || d2 === 0) continue;
      const d = Math.sqrt(d2);
      const nx = dx / d, ny = dy / d;
      // Separate the overlap so stones never interpenetrate.
      const push = (min - d) / 2 + 0.01;
      a.x -= nx * push; a.y -= ny * push;
      b.x += nx * push; b.y += ny * push;
      const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
      const along = rvx * nx + rvy * ny;
      if (along >= 0) continue;
      const impulse = -(1 + ICE.restitution) * along / 2;
      a.vx -= impulse * nx; a.vy -= impulse * ny;
      b.vx += impulse * nx; b.vy += impulse * ny;
      // A glancing hit hands over a whisper of turn.
      const tangent = rvx * -ny + rvy * nx;
      b.spin += tangent * 0.0016;
      a.spin -= tangent * 0.0012;
      a.touched = b.touched = true;
      if (Math.abs(along) > 18) events.push({ a, b, impact: Math.abs(along) });
    }
  }
}

/** Is the stone still in play once everything has stopped? */
export function stoneOutOfPlay(s) {
  if (s.y - STONE_R < SHEET.top || s.y + STONE_R > SHEET.bottom) return 'side';
  if (s.x - STONE_R > SHEET.backX) return 'back';
  if (s.delivered && !s.touched && s.x + STONE_R < SHEET.hogX) return 'hog';
  return null;
}

/**
 * Simulate a delivery on a clone of the sheet and report where it ends.
 * Used for the aim preview dots and by the AI's shot search.
 */
export function simulateShot(stones, team, aimAngle, weight, turn, sweepPlan = null) {
  const sim = cloneStones(stones);
  const stone = makeStone(team, SHEET.hackX, SHEET.centreY);
  stone.delivered = true;
  stone.vx = Math.cos(aimAngle) * weight;
  stone.vy = Math.sin(aimAngle) * weight;
  stone.spin = turn;
  sim.push(stone);
  const path = [];
  let t = 0;
  while (anyMoving(sim) && t < 30) {
    const sweeping = sweepPlan && sweepPlan(stone, t);
    stepStones(sim, 1 / 60, sweeping ? { active: true, stoneId: stone.id } : null);
    t += 1 / 60;
    if (path.length === 0 || Math.hypot(stone.x - path[path.length - 1].x, stone.y - path[path.length - 1].y) > 26) {
      path.push({ x: stone.x, y: stone.y });
    }
  }
  for (const s of sim) if (stoneOutOfPlay(s)) s.live = false;
  return { stones: sim, stone, path, seconds: t };
}
