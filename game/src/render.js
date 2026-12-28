// Rendering: the aurora rink, pebbled ice, glossy granite, brush trails,
// sweepers, the scoreboard in the sport's own spirit, and every overlay.
// Everything is drawn with canvas paths — no image files, no network.

import { SHEET, SHOT_CALLS, STAGE, STONE_R, TEAMS, WEIGHT } from './config.js';
import { distToButton, houseOrder } from './rules.js';

const FONT = '"Avenir Next", "Segoe UI", system-ui, sans-serif';
let pebbles = null;
let crowd = null;

function seeded(n) {
  let s = 1234567;
  return () => { s = (s * 16807) % 2147483647; return (s / 2147483647) * n; };
}

function makePebbles() {
  const rnd = seeded(1);
  pebbles = [];
  for (let i = 0; i < 2600; i++) {
    pebbles.push({
      x: SHEET.left + rnd() * (SHEET.right - SHEET.left),
      y: SHEET.top + rnd() * (SHEET.bottom - SHEET.top),
      r: 0.7 + rnd() * 1.7, a: 0.05 + rnd() * 0.16,
    });
  }
  crowd = [];
  const coats = ['#334155', '#475569', '#7c3aed', '#0ea5e9', '#f59e0b', '#e11d48', '#10b981', '#e2e8f0'];
  for (let row = 0; row < 2; row++) {
    for (let x = 108; x < 992; x += 17) {
      crowd.push({ x: x + rnd() * 6, y: 84 + row * 17, c: coats[Math.floor(rnd() * coats.length)], bob: rnd() * 6.28 });
    }
  }
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function text(ctx, str, x, y, size, colour, align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = colour;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function drawRink(ctx, g) {
  // Night surround with an aurora wash over the boards.
  const bg = ctx.createLinearGradient(0, 0, 0, STAGE.height);
  bg.addColorStop(0, '#0b1226');
  bg.addColorStop(0.55, '#101c38');
  bg.addColorStop(1, '#0a0f20');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, STAGE.width, STAGE.height);
  for (let i = 0; i < 3; i++) {
    const grad = ctx.createLinearGradient(0, 40 + i * 26, STAGE.width, 120 + i * 26);
    grad.addColorStop(0, 'rgba(52,211,153,0)');
    grad.addColorStop(0.35, `rgba(52,211,153,${0.10 - i * 0.025})`);
    grad.addColorStop(0.65, `rgba(56,189,248,${0.08 - i * 0.02})`);
    grad.addColorStop(1, 'rgba(167,139,250,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, 78 + i * 24);
    for (let x = 0; x <= STAGE.width; x += 64) {
      ctx.lineTo(x, 62 + i * 24 + Math.sin(x / 210 + g.time * 0.35 + i * 1.7) * 15);
    }
    ctx.lineTo(STAGE.width, 0);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();
  }
  // Crowd behind the far boards.
  if (!pebbles) makePebbles();
  for (const fan of crowd) {
    const bob = Math.sin(g.time * 2.2 + fan.bob) * 1.4;
    ctx.fillStyle = fan.c;
    ctx.beginPath();
    ctx.arc(fan.x, fan.y + bob, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fcd9b8';
    ctx.beginPath();
    ctx.arc(fan.x, fan.y - 6 + bob, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Wooden boards around the sheet.
  ctx.fillStyle = '#5b3a22';
  rr(ctx, SHEET.left - 14, SHEET.top - 14, SHEET.right - SHEET.left + 28, SHEET.bottom - SHEET.top + 28, 16);
  ctx.fill();
  ctx.fillStyle = '#7a4e2c';
  rr(ctx, SHEET.left - 9, SHEET.top - 9, SHEET.right - SHEET.left + 18, SHEET.bottom - SHEET.top + 18, 12);
  ctx.fill();
}

function drawIce(ctx) {
  const ice = ctx.createLinearGradient(SHEET.left, SHEET.top, SHEET.right, SHEET.bottom);
  ice.addColorStop(0, '#e8f2f8');
  ice.addColorStop(0.5, '#f4fafd');
  ice.addColorStop(1, '#dfeef7');
  ctx.fillStyle = ice;
  rr(ctx, SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top, 8);
  ctx.fill();
  ctx.save();
  rr(ctx, SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top, 8);
  ctx.clip();
  // Flooded-ice sheen bands.
  for (let i = 0; i < 7; i++) {
    ctx.fillStyle = `rgba(148,197,230,${0.05 + (i % 2) * 0.035})`;
    ctx.fillRect(SHEET.left + i * 132, SHEET.top, 66, SHEET.bottom - SHEET.top);
  }
  for (const p of pebbles) {
    ctx.fillStyle = `rgba(120,160,190,${p.a})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawLines(ctx) {
  ctx.save();
  rr(ctx, SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top, 8);
  ctx.clip();
  // Centre line and tee line.
  ctx.strokeStyle = 'rgba(37,99,235,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(SHEET.left, SHEET.centreY);
  ctx.lineTo(SHEET.right, SHEET.centreY);
  ctx.moveTo(SHEET.houseX, SHEET.top);
  ctx.lineTo(SHEET.houseX, SHEET.bottom);
  ctx.stroke();
  // Hog line (red) and back line.
  ctx.strokeStyle = 'rgba(220,38,38,0.85)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(SHEET.hogX, SHEET.top);
  ctx.lineTo(SHEET.hogX, SHEET.bottom);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(SHEET.backX, SHEET.top);
  ctx.lineTo(SHEET.backX, SHEET.bottom);
  ctx.stroke();
  // Free-guard zone shading between hog line and house.
  ctx.fillStyle = 'rgba(251,191,36,0.10)';
  ctx.fillRect(SHEET.hogX, SHEET.centreY - SHEET.houseR, SHEET.houseX - SHEET.houseR - SHEET.hogX, SHEET.houseR * 2);
  text(ctx, 'FREE-GUARD ZONE', (SHEET.hogX + SHEET.houseX - SHEET.houseR) / 2, SHEET.centreY - SHEET.houseR + 13, 10, 'rgba(146,64,14,0.75)', 'center', 800);
  text(ctx, 'HOG LINE', SHEET.hogX, SHEET.top + 13, 10, 'rgba(185,28,28,0.8)', 'center', 800);
  // The hack.
  ctx.fillStyle = '#1e293b';
  rr(ctx, SHEET.hackX - 26, SHEET.centreY - 17, 12, 34, 3);
  ctx.fill();
  ctx.fillStyle = '#475569';
  rr(ctx, SHEET.hackX - 24, SHEET.centreY - 14, 8, 11, 2);
  ctx.fill();
  rr(ctx, SHEET.hackX - 24, SHEET.centreY + 3, 8, 11, 2);
  ctx.fill();
  ctx.restore();
}

function drawHouse(ctx, g) {
  const rings = [
    [SHEET.houseR, '#2563eb'],
    [SHEET.houseR * 0.66, '#f8fafc'],
    [SHEET.houseR * 0.36, '#dc2626'],
    [SHEET.houseR * 0.13, '#f8fafc'],
  ];
  for (const [r, colour] of rings) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(SHEET.houseX, SHEET.centreY, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(15,23,42,0.18)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  // Button cross.
  ctx.strokeStyle = 'rgba(220,38,38,0.9)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(SHEET.houseX - 9, SHEET.centreY);
  ctx.lineTo(SHEET.houseX + 9, SHEET.centreY);
  ctx.moveTo(SHEET.houseX, SHEET.centreY - 9);
  ctx.lineTo(SHEET.houseX, SHEET.centreY + 9);
  ctx.stroke();
  // Pulse on the stone lying shot.
  const order = houseOrder(g.stones);
  if (order.length && g.phase !== 'slide') {
    const s = order[0].stone;
    const pulse = STONE_R + 5 + Math.sin(g.time * 3.2) * 2.2;
    ctx.strokeStyle = TEAMS[s.team].handle;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.arc(s.x, s.y, pulse, g.time * 0.8, g.time * 0.8 + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

export function drawStone(ctx, s, highlight = false) {
  ctx.save();
  ctx.globalAlpha = s.fade;
  // Shadow and granite body.
  ctx.fillStyle = 'rgba(15,40,70,0.28)';
  ctx.beginPath();
  ctx.ellipse(s.x + 3, s.y + 5, STONE_R, STONE_R * 0.82, 0, 0, Math.PI * 2);
  ctx.fill();
  const body = ctx.createRadialGradient(s.x - 5, s.y - 6, 3, s.x, s.y, STONE_R + 2);
  body.addColorStop(0, '#9fb4c4');
  body.addColorStop(0.55, '#64798c');
  body.addColorStop(1, '#3d4f61');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(s.x, s.y, STONE_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(10,25,40,0.55)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  // Running band speckle.
  ctx.fillStyle = 'rgba(226,240,250,0.5)';
  for (let i = 0; i < 7; i++) {
    const a = s.angle + i * 0.9;
    ctx.beginPath();
    ctx.arc(s.x + Math.cos(a) * (STONE_R - 3.5), s.y + Math.sin(a) * (STONE_R - 3.5), 1.1, 0, Math.PI * 2);
    ctx.fill();
  }
  // Team handle: a gooseneck grip you can read across the rink.
  const team = TEAMS[s.team];
  ctx.fillStyle = team.handleDark;
  ctx.beginPath();
  ctx.arc(s.x, s.y, 9.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = team.handle;
  ctx.beginPath();
  ctx.arc(s.x, s.y, 8.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(s.angle);
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  rr(ctx, -7.5, -2.6, 15, 5.2, 2.6);
  ctx.fill();
  ctx.fillStyle = team.handleDark;
  ctx.beginPath();
  ctx.arc(5.6, 0, 2.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (highlight) {
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(s.x, s.y, STONE_R + 3.5, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBrushTrail(ctx, g) {
  // Polished ice where the brushes have worked — brighter and glassier.
  for (const p of g.brushTrail) {
    const a = Math.max(0, 0.34 - p.age * 0.05);
    if (a <= 0) continue;
    ctx.fillStyle = `rgba(255,255,255,${a})`;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 17, 11, p.angle || 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(125,211,252,${a * 0.55})`;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 11, 6.5, p.angle || 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSweepers(ctx, g) {
  if (!g.sweepActive || !g.slidingStone) return;
  const s = g.slidingStone;
  const sp = Math.hypot(s.vx, s.vy) || 1;
  const ux = s.vx / sp, uy = s.vy / sp;
  for (const side of [-1, 1]) {
    const bx = s.x + ux * 40 - uy * side * 27;
    const by = s.y + uy * 40 + ux * side * 27;
    const scrub = Math.sin(g.time * 26 + side * 2.4) * 8;
    // Curler: boots, jacket, head — seen from above, leaning into the brush.
    ctx.fillStyle = 'rgba(15,40,70,0.25)';
    ctx.beginPath();
    ctx.ellipse(bx + 3, by + 7, 16, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = TEAMS[s.team].handleDark;
    ctx.beginPath();
    ctx.ellipse(bx, by, 14, 10.5, Math.atan2(uy, ux), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = TEAMS[s.team].handle;
    ctx.beginPath();
    ctx.ellipse(bx, by, 10, 7.5, Math.atan2(uy, ux), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fcd9b8';
    ctx.beginPath();
    ctx.arc(bx + ux * 5, by + uy * 5, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = TEAMS[s.team].handleDark;
    ctx.beginPath();
    ctx.arc(bx + ux * 5, by + uy * 5, 6, Math.PI * 0.9, Math.PI * 1.9);
    ctx.fill();
    // Brush head scrubbing ahead of the stone.
    const hx = bx + ux * 24 - uy * scrub * 0.4;
    const hy = by + uy * 24 + ux * scrub * 0.4;
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(bx + ux * 8, by + uy * 8);
    ctx.lineTo(hx, hy);
    ctx.stroke();
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(Math.atan2(uy, ux) + Math.PI / 2);
    ctx.fillStyle = '#facc15';
    rr(ctx, -13, -3.4, 26, 6.8, 3);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = -11; i <= 11; i += 4) ctx.fillRect(i, 2.6, 2, 3.4);
    ctx.restore();
  }
  const labelX = s.x + ux * 30;
  const labelY = s.y + uy * 30 - 52;
  ctx.fillStyle = 'rgba(3,105,161,0.92)';
  rr(ctx, labelX - 52, labelY - 13, 104, 26, 13);
  ctx.fill();
  text(ctx, 'SWEEPING!', labelX, labelY + 1, 14, '#fff', 'center', 900);
}

function drawAim(ctx, g) {
  if (g.phase !== 'aim' && g.phase !== 'charge') return;
  // Broom target where the skip stands.
  const tx = SHEET.houseX + 40;
  const ty = g.aimY;
  ctx.strokeStyle = 'rgba(220,38,38,0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(tx, ty, 12, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(tx - 17, ty); ctx.lineTo(tx - 5, ty);
  ctx.moveTo(tx + 5, ty); ctx.lineTo(tx + 17, ty);
  ctx.moveTo(tx, ty - 17); ctx.lineTo(tx, ty - 5);
  ctx.moveTo(tx, ty + 5); ctx.lineTo(tx, ty + 17);
  ctx.stroke();
  // Predicted line: simulated dots that bend with the turn.
  if (g.preview) {
    g.preview.forEach((p, i) => {
      const fade = 1 - i / Math.max(1, g.preview.length);
      ctx.fillStyle = `rgba(2,132,199,${0.18 + fade * 0.62})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3.6 - fade * 0.8, 0, Math.PI * 2);
      ctx.fill();
    });
    const end = g.preview[g.preview.length - 1];
    if (end) {
      ctx.strokeStyle = 'rgba(2,132,199,0.85)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(end.x, end.y, STONE_R, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  // The stone waiting in the hack.
  const waiting = { x: SHEET.hackX, y: SHEET.centreY, team: g.turnTeam, angle: g.time * 0.6 + g.turn, fade: 1 };
  drawStone(ctx, waiting, true);
  // Turn arrow curling off the stone.
  const dir = g.turn >= 0 ? 1 : -1;
  ctx.strokeStyle = TEAMS[g.turnTeam].handle;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(SHEET.hackX + 34, SHEET.centreY + dir * 22, 20, dir > 0 ? -1.9 : 1.9, dir > 0 ? -0.2 : 0.2, dir < 0);
  ctx.stroke();
  text(ctx, g.turn === 0 ? 'NO TURN' : g.turn > 0 ? 'IN-TURN ↷' : 'OUT-TURN ↶',
    SHEET.hackX + 58, SHEET.centreY + dir * 46, 12, '#0c4a6e', 'left', 900);
}

function drawParticles(ctx, g) {
  for (const p of g.particles) {
    ctx.fillStyle = p.colour;
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(10,18,38,0.88)';
  rr(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(125,211,252,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function drawTopBar(ctx, g) {
  panel(ctx, 14, 10, 1252, 58);
  text(ctx, '❄ AURORA CURLING CLUB', 30, 39, 21, '#e0f2fe', 'left', 900);
  // Score, big and unambiguous.
  const cx = 640;
  ctx.fillStyle = TEAMS[0].handle;
  ctx.beginPath(); ctx.arc(cx - 168, 39, 11, 0, Math.PI * 2); ctx.fill();
  text(ctx, `EMBER  ${g.scores[0]}`, cx - 148, 39, 24, TEAMS[0].ink, 'left', 900);
  text(ctx, '—', cx, 39, 24, '#94a3b8', 'center', 900);
  text(ctx, `${g.scores[1]}  GLACIER`, cx + 148, 39, 24, TEAMS[1].ink, 'right', 900);
  ctx.fillStyle = TEAMS[1].handle;
  ctx.beginPath(); ctx.arc(cx + 168, 39, 11, 0, Math.PI * 2); ctx.fill();
  text(ctx, `END ${Math.min(g.end, g.endsTotal)} OF ${g.endsTotal}`, 1010, 28, 17, '#fde68a', 'center', 900);
  const hammerTeam = TEAMS[g.hammer];
  text(ctx, `🔨 HAMMER: ${hammerTeam.name}`, 1010, 52, 14, hammerTeam.handle, 'center', 900);
  text(ctx, g.modeLabel, 1248, 39, 13, '#94a3b8', 'right', 800);
}

function drawSidePanel(ctx, g) {
  const x = 1014, w = 252;
  panel(ctx, x, 128, w, 464);
  const team = TEAMS[g.turnTeam];
  text(ctx, g.phase === 'slide' ? 'STONE AWAY…' : `${team.name} TO THROW`, x + w / 2, 152, 17, team.handle, 'center', 900);
  // Stones remaining as pips.
  for (let t = 0; t < 2; t++) {
    const y = 182 + t * 26;
    text(ctx, TEAMS[t].short, x + 18, y, 12, TEAMS[t].handle, 'left', 900);
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i < 8 - g.thrown[t] ? TEAMS[t].handle : 'rgba(148,163,184,0.25)';
      ctx.beginPath();
      ctx.arc(x + 62 + i * 21, y, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillRect(x + 62 + i * 21 - 4.5, y - 1.4, 9, 2.8);
    }
    if (g.hammer === t) text(ctx, '🔨', x + w - 20, y, 15, '#fde68a', 'center');
  }
  // Lying shot readout.
  const lying = g.lying;
  if (lying) {
    text(ctx, `${TEAMS[lying.team].name} LYING ${lying.count}`, x + w / 2, 246, 15, TEAMS[lying.team].handle, 'center', 900);
  } else {
    text(ctx, 'HOUSE EMPTY — DRAW IN', x + w / 2, 246, 13, '#cbd5e1', 'center', 800);
  }
  // Shot calls (clickable).
  text(ctx, 'SHOT CALL  (1–4)', x + 18, 276, 12, '#94a3b8', 'left', 900);
  SHOT_CALLS.forEach((call, i) => {
    const bx = x + 14 + (i % 2) * 116;
    const by = 290 + Math.floor(i / 2) * 44;
    const active = g.call === call.id;
    ctx.fillStyle = active ? team.handle : 'rgba(30,41,59,0.95)';
    rr(ctx, bx, by, 108, 36, 9);
    ctx.fill();
    ctx.strokeStyle = active ? '#fff' : 'rgba(148,163,184,0.4)';
    ctx.lineWidth = active ? 2 : 1;
    ctx.stroke();
    text(ctx, call.label, bx + 54, by + 18, 14, active ? '#fff' : '#e2e8f0', 'center', 900);
    g.buttons.push({ id: `call:${call.id}`, x: bx, y: by, w: 108, h: 36 });
  });
  // Weight meter with named zones — the weight set matches the shot played.
  text(ctx, 'WEIGHT', x + 18, 392, 12, '#94a3b8', 'left', 900);
  const mx = x + 18, mw = w - 36, my = 404, mh = 26;
  let prev = WEIGHT.min;
  for (const zone of WEIGHT.zones) {
    const zx = mx + ((prev - WEIGHT.min) / (WEIGHT.max - WEIGHT.min)) * mw;
    const zw = ((zone.to - prev) / (WEIGHT.max - WEIGHT.min)) * mw;
    ctx.fillStyle = zone.colour;
    ctx.globalAlpha = 0.85;
    ctx.fillRect(zx, my, zw, mh);
    ctx.globalAlpha = 1;
    text(ctx, zone.name, zx + zw / 2, my + mh + 12, 10, zone.colour, 'center', 900);
    prev = zone.to;
  }
  const wx = mx + ((g.weight - WEIGHT.min) / (WEIGHT.max - WEIGHT.min)) * mw;
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.moveTo(wx, my - 7);
  ctx.lineTo(wx - 7, my - 17);
  ctx.lineTo(wx + 7, my - 17);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(wx - 1.6, my - 4, 3.2, mh + 8);
  // Turn meter.
  text(ctx, 'TURN  (Q / E)', x + 18, 472, 12, '#94a3b8', 'left', 900);
  const tx = x + 18, tw = w - 36;
  ctx.fillStyle = 'rgba(30,41,59,0.95)';
  rr(ctx, tx, 484, tw, 16, 8);
  ctx.fill();
  ctx.fillStyle = team.handle;
  const turnX = tx + ((g.turn + 1) / 2) * tw;
  ctx.beginPath();
  ctx.arc(turnX, 492, 9, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, 'OUT ↶', tx + 4, 514, 11, '#cbd5e1', 'left', 800);
  text(ctx, '↷ IN', tx + tw - 4, 514, 11, '#cbd5e1', 'right', 800);
  // Controls, always on screen.
  const help = g.phase === 'slide'
    ? ['HOLD SPACE / MOUSE — SWEEP!', 'Sweeping: farther + straighter']
    : ['MOUSE aim · ←/→ fine aim', 'HOLD SPACE charge, release!', 'Q/E turn · 1–4 shot call'];
  help.forEach((line, i) => {
    text(ctx, line, x + w / 2, 540 + i * 19, 12.5, i === 0 ? '#fde68a' : '#cbd5e1', 'center', 800);
  });
}

function drawBottomBar(ctx, g) {
  panel(ctx, 14, 606, 986, 100);
  // End-by-end scoreboard, the way a rink posts it.
  const x0 = 34, colW = 52;
  text(ctx, 'END', x0, 628, 12, '#94a3b8', 'left', 900);
  for (let e = 1; e <= g.endsTotal; e++) {
    text(ctx, String(e), x0 + 118 + (e - 1) * colW, 628, 13, e === g.end ? '#fde68a' : '#cbd5e1', 'center', 900);
  }
  text(ctx, 'TOTAL', x0 + 118 + g.endsTotal * colW + 16, 628, 12, '#94a3b8', 'center', 900);
  for (let t = 0; t < 2; t++) {
    const y = 652 + t * 26;
    ctx.fillStyle = TEAMS[t].handle;
    ctx.beginPath(); ctx.arc(x0 + 2, y, 8, 0, Math.PI * 2); ctx.fill();
    text(ctx, TEAMS[t].name, x0 + 16, y, 13, TEAMS[t].ink, 'left', 900);
    for (let e = 1; e <= g.endsTotal; e++) {
      const v = g.endScores[t][e - 1];
      text(ctx, v === undefined ? '·' : String(v), x0 + 118 + (e - 1) * colW, y, 15,
        v > 0 ? TEAMS[t].handle : '#64748b', 'center', 900);
    }
    text(ctx, String(g.scores[t]), x0 + 118 + g.endsTotal * colW + 16, y, 17, '#fff', 'center', 900);
  }
  // Commentary line.
  const msgX = 1014;
  panel(ctx, msgX, 606, 252, 100);
  wrapText(ctx, g.message, msgX + 126, 640, 228, 15, '#e0f2fe');
  if (g.subMessage) wrapText(ctx, g.subMessage, msgX + 126, 682, 228, 12, '#94a3b8');
}

function wrapText(ctx, str, cx, cy, maxW, size, colour) {
  ctx.font = `800 ${size}px ${FONT}`;
  const words = String(str).split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    if (ctx.measureText(`${line} ${word}`).width > maxW && line) { lines.push(line); line = word; }
    else line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  lines.slice(0, 3).forEach((l, i) => {
    text(ctx, l, cx, cy + (i - (lines.length - 1) / 2) * (size + 4), size, colour, 'center', 800);
  });
}

function bigButton(ctx, g, id, x, y, w, h, label, active, colour = '#0ea5e9') {
  ctx.fillStyle = active ? colour : 'rgba(15,28,52,0.92)';
  rr(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = active ? '#fff' : 'rgba(125,211,252,0.5)';
  ctx.lineWidth = active ? 2.5 : 1.5;
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2, 17, active ? '#fff' : '#e2e8f0', 'center', 900);
  g.buttons.push({ id, x, y, w, h });
}

function drawMenu(ctx, g) {
  ctx.fillStyle = 'rgba(6,12,28,0.72)';
  ctx.fillRect(0, 0, STAGE.width, STAGE.height);
  panel(ctx, 330, 92, 620, 536);
  text(ctx, '❄ AURORA CURLING CLUB ❄', 640, 142, 34, '#e0f2fe', 'center', 900);
  text(ctx, 'Draws, guards, freezes and thundering takeouts —', 640, 178, 16, '#bae6fd', 'center', 700);
  text(ctx, 'eight stones an end, hammer in hand, brush at the ready.', 640, 200, 16, '#bae6fd', 'center', 700);
  text(ctx, 'MATCH', 400, 244, 13, '#94a3b8', 'left', 900);
  bigButton(ctx, g, 'mode:ai', 400, 258, 232, 46, '🤖  VS GLACIER AI', g.mode === 'ai', TEAMS[1].handleDark);
  bigButton(ctx, g, 'mode:2p', 648, 258, 232, 46, '👥  TWO PLAYERS', g.mode === '2p', TEAMS[0].handleDark);
  text(ctx, 'AI SKIP', 400, 332, 13, '#94a3b8', 'left', 900);
  ['club', 'pro', 'champion'].forEach((level, i) => {
    bigButton(ctx, g, `diff:${level}`, 400 + i * 164, 346, 152, 42, level.toUpperCase(), g.difficulty === level);
  });
  text(ctx, 'ENDS', 400, 416, 13, '#94a3b8', 'left', 900);
  [4, 6, 8].forEach((n, i) => {
    bigButton(ctx, g, `ends:${n}`, 400 + i * 164, 430, 152, 42, `${n} ENDS`, g.endsTotal === n);
  });
  bigButton(ctx, g, 'start', 470, 496, 340, 58, '🥌  SLIDE OUT — PLAY', true, '#059669');
  text(ctx, 'Mouse aim · hold SPACE to charge weight · Q/E turn · hold SPACE to sweep', 640, 584, 14, '#cbd5e1', 'center', 700);
  text(ctx, 'Free-guard zone in force · blank end keeps the hammer · tied? extra end!', 640, 606, 13, '#94a3b8', 'center', 700);
}

function drawEndSummary(ctx, g) {
  ctx.fillStyle = 'rgba(6,12,28,0.55)';
  ctx.fillRect(0, 0, STAGE.width, STAGE.height);
  panel(ctx, 390, 196, 500, 300);
  const c = g.lastCount;
  text(ctx, `END ${g.end} COUNTED`, 640, 238, 20, '#94a3b8', 'center', 900);
  if (c.scorer === -1) {
    text(ctx, 'BLANK END', 640, 292, 40, '#e2e8f0', 'center', 900);
    text(ctx, `${TEAMS[g.hammer].name} keeps the hammer 🔨`, 640, 334, 17, '#bae6fd', 'center', 800);
  } else {
    text(ctx, `${TEAMS[c.scorer].name} SCORES ${c.points}`, 640, 292, 40, TEAMS[c.scorer].handle, 'center', 900);
    text(ctx, c.points >= 3 ? 'A crooked number on the board!' : 'The house tells the story.', 640, 334, 17, '#bae6fd', 'center', 800);
  }
  text(ctx, `EMBER ${g.scores[0]}  —  ${g.scores[1]} GLACIER`, 640, 382, 24, '#fff', 'center', 900);
  bigButton(ctx, g, 'nextEnd', 500, 416, 280, 52, g.end >= g.endsTotal ? 'FINAL RESULT →' : `END ${g.end + 1} →`, true, '#059669');
}

function drawMatchOver(ctx, g) {
  ctx.fillStyle = 'rgba(6,12,28,0.62)';
  ctx.fillRect(0, 0, STAGE.width, STAGE.height);
  panel(ctx, 360, 150, 560, 420);
  const winner = g.scores[0] === g.scores[1] ? -1 : g.scores[0] > g.scores[1] ? 0 : 1;
  text(ctx, '🏆', 640, 216, 54, '#fde68a', 'center');
  text(ctx, winner === -1 ? 'A DEAD HEAT' : `${TEAMS[winner].name} TAKES THE BONSPIEL`, 640, 272, 30,
    winner === -1 ? '#e2e8f0' : TEAMS[winner].handle, 'center', 900);
  text(ctx, `EMBER ${g.scores[0]}  —  ${g.scores[1]} GLACIER`, 640, 318, 28, '#fff', 'center', 900);
  const s = g.stats;
  text(ctx, `Takeouts ${s.takeouts[0]}–${s.takeouts[1]}   ·   Stones in house ${s.inHouse[0]}–${s.inHouse[1]}   ·   Sweeps ${s.sweeps}`, 640, 362, 15, '#bae6fd', 'center', 800);
  text(ctx, 'Good curling! The ice is yours again whenever you like.', 640, 394, 15, '#94a3b8', 'center', 700);
  bigButton(ctx, g, 'rematch', 440, 432, 190, 52, '↻ REMATCH', true, '#059669');
  bigButton(ctx, g, 'menu', 650, 432, 190, 52, 'CLUB MENU', false);
}

export function drawGame(ctx, g) {
  g.buttons = [];
  drawRink(ctx, g);
  drawIce(ctx);
  drawLines(ctx);
  drawHouse(ctx, g);
  drawBrushTrail(ctx, g);
  drawAim(ctx, g);
  // Counting stones get a halo at the count.
  const counting = new Set(g.countingIds || []);
  for (const s of g.stones) {
    if (s.live || s.fade > 0) drawStone(ctx, s, counting.has(s.id));
  }
  drawSweepers(ctx, g);
  drawParticles(ctx, g);
  drawTopBar(ctx, g);
  drawSidePanel(ctx, g);
  drawBottomBar(ctx, g);
  if (g.screen === 'menu') drawMenu(ctx, g);
  else if (g.screen === 'endSummary') drawEndSummary(ctx, g);
  else if (g.screen === 'matchOver') drawMatchOver(ctx, g);
  if (g.paused) {
    ctx.fillStyle = 'rgba(6,12,28,0.6)';
    ctx.fillRect(0, 0, STAGE.width, STAGE.height);
    text(ctx, '⏸ PAUSED — P to resume', 640, 360, 30, '#fff', 'center', 900);
  }
}

export { distToButton };
