// Duskwater — the painted evening. Sky, water, mountains and dock are
// redrawn every frame from the clock, so 17:00 gold melts into 22:00
// starlight with no cut. The angler is a silhouette; the line tells the
// story of the fight by how straight and how hot it runs.

import { W, H, HORIZON, DOCK_Y, ANGLER_X, SPOTS, clamp, lerp, smooth } from './world.js';
import { drawFish } from './fishart.js';

// Keyframed palettes: [hour, skyTop, skyMid, skyLow, waterTop, waterDeep, hill]
const PALETTES = [
  [17.0, '#7fb2d9', '#f2c98a', '#ffd9a0', '#5f8fa8', '#2e5a72', '#4a6b74'],
  [18.3, '#5d7fb8', '#e8906a', '#ffc478', '#4d7290', '#26495f', '#3c5560'],
  [19.4, '#3c4a7d', '#c65f63', '#f59a5c', '#3a5a76', '#1d3549', '#2c414e'],
  [20.4, '#232c52', '#6b4a72', '#c46a5e', '#273e58', '#142636', '#1e303c'],
  [21.4, '#111830', '#2c3358', '#5c4a66', '#1a2c42', '#0c1a29', '#15242f'],
  [22.0, '#0a1128', '#1c2447', '#3c3a5c', '#14243a', '#081422', '#101d27'],
];

function hexRgb(color) {
  if (color.startsWith('rgb')) return color.match(/\d+/g).slice(0, 3).map(Number);
  return [parseInt(color.slice(1, 3), 16), parseInt(color.slice(3, 5), 16), parseInt(color.slice(5, 7), 16)];
}
function mix(a, b, t) {
  const ca = hexRgb(a); const cb = hexRgb(b);
  return `rgb(${ca.map((v, i) => Math.round(lerp(v, cb[i], t))).join(',')})`;
}
export function paletteAt(hour) {
  const h = clamp(hour, 17, 22);
  let i = 0;
  while (i < PALETTES.length - 2 && PALETTES[i + 1][0] < h) i++;
  const a = PALETTES[i]; const b = PALETTES[i + 1];
  const t = smooth(clamp((h - a[0]) / (b[0] - a[0]), 0, 1));
  return {
    skyTop: mix(a[1], b[1], t), skyMid: mix(a[2], b[2], t), skyLow: mix(a[3], b[3], t),
    waterTop: mix(a[4], b[4], t), waterDeep: mix(a[5], b[5], t), hill: mix(a[6], b[6], t),
    night: clamp((h - 19.8) / 1.6, 0, 1),          // 0 dusk → 1 full night
    dusk: clamp(1 - Math.abs(h - 19.2) / 2.4, 0, 1), // peak colour around sunset
  };
}

// Deterministic star field and pine line: same lake every evening.
const STARS = Array.from({ length: 170 }, (_, i) => {
  const r = (n) => { const v = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return v - Math.floor(v); };
  return { x: r(1) * W, y: r(2) * HORIZON * 0.82, s: 0.6 + r(3) * 1.7, tw: r(4) * 6.28 };
});
const PINES = Array.from({ length: 90 }, (_, i) => {
  const r = (n) => { const v = Math.sin(i * 269.5 + n * 183.3) * 28001.8; return v - Math.floor(v); };
  return { x: r(1) * W, h: 16 + r(2) * 42, w: 7 + r(3) * 9 };
});

function ridge(ctx, baseY, amp, seed, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, HORIZON + 2);
  for (let x = 0; x <= W; x += 16) {
    const y = baseY
      - Math.abs(Math.sin(x * 0.004 + seed)) * amp
      - Math.sin(x * 0.013 + seed * 2) * amp * 0.32
      - Math.sin(x * 0.041 + seed * 5) * amp * 0.1;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, HORIZON + 2);
  ctx.closePath();
  ctx.fill();
}

function pine(ctx, x, y, h, w, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - 1.2, y - h * 0.18, 2.4, h * 0.18);
  for (let i = 0; i < 3; i++) {
    const yy = y - h * (0.12 + i * 0.27);
    const ww = w * (1 - i * 0.26);
    ctx.beginPath();
    ctx.moveTo(x - ww / 2, yy);
    ctx.lineTo(x, yy - h * 0.42);
    ctx.lineTo(x + ww / 2, yy);
    ctx.closePath(); ctx.fill();
  }
}

function drawSky(ctx, g, pal) {
  const hour = g.clock / 60;
  const grad = ctx.createLinearGradient(0, 0, 0, HORIZON);
  grad.addColorStop(0, pal.skyTop);
  grad.addColorStop(0.58, pal.skyMid);
  grad.addColorStop(1, pal.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, HORIZON + 1);

  if (pal.night > 0.02) {
    for (const s of STARS) {
      const a = pal.night * (0.45 + 0.55 * Math.abs(Math.sin(g.time * 0.7 + s.tw)));
      ctx.fillStyle = `rgba(235,240,255,${a.toFixed(3)})`;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.s, 0, Math.PI * 2); ctx.fill();
    }
  }

  // The sun sinks west (left of centre); the moon climbs east.
  const sunT = clamp((hour - 17) / 2.9, 0, 1);
  const sunX = lerp(430, 300, sunT);
  const sunY = lerp(150, HORIZON + 26, sunT * sunT);
  if (sunY < HORIZON + 10) {
    const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 240);
    glow.addColorStop(0, 'rgba(255,214,140,0.85)');
    glow.addColorStop(0.25, 'rgba(255,160,90,0.38)');
    glow.addColorStop(1, 'rgba(255,140,80,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 240, sunY - 240, 480, 480);
    ctx.fillStyle = '#ffe3ae';
    ctx.beginPath(); ctx.arc(sunX, sunY, 30, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,190,110,0.9)';
    ctx.beginPath(); ctx.arc(sunX, sunY, 24, 0, Math.PI * 2); ctx.fill();
  }
  const moonT = clamp((hour - 19.2) / 2.8, 0, 1);
  if (moonT > 0) {
    const mx = lerp(1010, 930, moonT);
    const my = lerp(HORIZON - 30, 118, smooth(moonT));
    const glow = ctx.createRadialGradient(mx, my, 4, mx, my, 130);
    glow.addColorStop(0, `rgba(220,230,255,${0.5 * moonT})`);
    glow.addColorStop(1, 'rgba(220,230,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(mx - 130, my - 130, 260, 260);
    ctx.fillStyle = '#eef1f6';
    ctx.beginPath(); ctx.arc(mx, my, 25, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(180,190,205,0.55)';
    for (const [cx, cy, cr] of [[-8, -4, 5], [7, 6, 4], [2, -11, 3], [-3, 11, 3.4]]) {
      ctx.beginPath(); ctx.arc(mx + cx, my + cy, cr, 0, Math.PI * 2); ctx.fill();
    }
    g._moon = { x: mx, y: my, t: moonT };
  } else g._moon = null;
  g._sun = { x: sunX, y: sunY, t: sunT };

  // Long dusk clouds, lit from underneath, drifting almost imperceptibly.
  ctx.save();
  for (let i = 0; i < 7; i++) {
    const cx = ((i * 263 + g.time * (2.2 + i * 0.4)) % (W + 420)) - 210;
    const cy = 58 + (i % 4) * 52 + Math.sin(i * 2.4) * 14;
    const cw = 150 + (i % 3) * 90;
    const warm = pal.dusk;
    ctx.fillStyle = `rgba(${Math.round(lerp(90, 255, warm * 0.75))},${Math.round(lerp(95, 165, warm * 0.6))},${Math.round(lerp(130, 130, warm * 0.3))},${0.16 + warm * 0.2})`;
    for (const [ox, oy, rx, ry] of [[0, 0, cw, 13], [-cw * 0.4, 6, cw * 0.6, 10], [cw * 0.42, 5, cw * 0.55, 9]]) {
      ctx.beginPath(); ctx.ellipse(cx + ox, cy + oy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();

  ridge(ctx, HORIZON - 66, 118, 1.7, mix(pal.hill, pal.skyMid, 0.45));
  ridge(ctx, HORIZON - 26, 74, 4.2, mix(pal.hill, '#000000', 0.12));
  for (const p of PINES) pine(ctx, p.x, HORIZON + 2, p.h, p.w, mix(pal.hill, '#000000', 0.38));
}

function drawWater(ctx, g, pal) {
  const grad = ctx.createLinearGradient(0, HORIZON, 0, H);
  grad.addColorStop(0, pal.waterTop);
  grad.addColorStop(0.35, mix(pal.waterTop, pal.waterDeep, 0.55));
  grad.addColorStop(1, pal.waterDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, HORIZON, W, H - HORIZON);

  // Reflected light: a broken glitter path under sun, then under moon.
  const glitter = (cx, strength, rgb) => {
    if (strength <= 0.02) return;
    for (let i = 0; i < 90; i++) {
      const r = (n) => { const v = Math.sin(i * 91.7 + n * 47.3) * 24634.6; return v - Math.floor(v); };
      const yy = HORIZON + 6 + Math.pow(r(1), 1.4) * (H - HORIZON - 30);
      const spread = 26 + (yy - HORIZON) * 0.55;
      const xx = cx + (r(2) - 0.5) * 2 * spread + Math.sin(g.time * 1.6 + i) * 5;
      const len = 8 + r(3) * 34 * (0.4 + (yy - HORIZON) / (H - HORIZON));
      const a = strength * (0.1 + r(4) * 0.4) * (0.65 + 0.35 * Math.sin(g.time * 2.4 + i * 1.7));
      ctx.strokeStyle = `rgba(${rgb},${Math.max(0, a).toFixed(3)})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(xx - len / 2, yy); ctx.lineTo(xx + len / 2, yy); ctx.stroke();
    }
  };
  if (g._sun) glitter(g._sun.x, clamp(1 - g._sun.t * 1.15, 0, 1), '255,196,120');
  if (g._moon) glitter(g._moon.x, g._moon.t * 0.9, '205,220,255');

  // Gentle moving wavelets across the whole lake.
  ctx.lineWidth = 1.2;
  for (let row = 0; row < 9; row++) {
    const yy = HORIZON + 22 + row * 30;
    ctx.strokeStyle = `rgba(255,255,255,${0.05 + row * 0.008})`;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 32) {
      const y = yy + Math.sin(x * 0.02 + g.time * (0.9 + row * 0.12) + row * 1.7) * 2.2;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // Horizon seam of last light.
  ctx.fillStyle = `rgba(255,190,120,${0.25 * pal.dusk + 0.05})`;
  ctx.fillRect(0, HORIZON - 1, W, 2);
}

function drawSpotProps(ctx, g, pal) {
  const spot = SPOTS[g.spot].id;
  const dark = mix(pal.hill, '#000000', 0.55);
  if (spot === 'reed') {
    // Reed beds left and right, cattails nodding; the cast lands between.
    for (let i = 0; i < 46; i++) {
      const side = i < 24 ? 0 : 1;
      const r = (n) => { const v = Math.sin(i * 57.3 + n * 91.1) * 19341.7; return v - Math.floor(v); };
      const x = side ? 1060 + r(1) * 220 : 430 + r(1) * 150;
      const base = HORIZON + 66 + r(2) * 130;
      const hgt = 74 + r(3) * 86;
      const sway = Math.sin(g.time * 1.1 + i * 1.3) * 5;
      ctx.strokeStyle = i % 3 ? 'rgba(52,84,58,0.9)' : 'rgba(84,110,62,0.9)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(x, base);
      ctx.quadraticCurveTo(x + sway * 0.4, base - hgt * 0.6, x + sway, base - hgt);
      ctx.stroke();
      if (i % 4 === 0) {
        ctx.fillStyle = '#5d4630';
        ctx.beginPath();
        ctx.ellipse(x + sway, base - hgt + 12, 4.4, 15, sway * 0.02, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (spot === 'deep') {
    // A channel buoy, blinking slow red over the cold water.
    const bx = 1092;
    const by = HORIZON + 74 + Math.sin(g.time * 1.3) * 3;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(bx, by + 16, 34, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#a63d34';
    ctx.beginPath();
    ctx.moveTo(bx - 24, by + 14); ctx.lineTo(bx - 12, by - 8);
    ctx.lineTo(bx + 12, by - 8); ctx.lineTo(bx + 24, by + 14);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8e2d4';
    ctx.fillRect(bx - 15, by + 2, 30, 5);
    ctx.fillStyle = dark;
    ctx.fillRect(bx - 2, by - 34, 4, 27);
    const blink = Math.pow(Math.max(0, Math.sin(g.time * 1.7)), 6);
    const lampGlow = ctx.createRadialGradient(bx, by - 38, 1, bx, by - 38, 44);
    lampGlow.addColorStop(0, `rgba(255,90,70,${0.75 * blink})`);
    lampGlow.addColorStop(1, 'rgba(255,90,70,0)');
    ctx.fillStyle = lampGlow;
    ctx.beginPath(); ctx.arc(bx, by - 38, 44, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = blink > 0.4 ? '#ff7a5c' : '#7a3a30';
    ctx.beginPath(); ctx.arc(bx, by - 38, 5, 0, Math.PI * 2); ctx.fill();
  } else {
    // Old Dock spot: two spare pilings and a moored rowboat silhouette.
    ctx.fillStyle = dark;
    for (const px of [520, 1180]) {
      ctx.fillRect(px, HORIZON + 26, 13, 92);
      ctx.beginPath(); ctx.ellipse(px + 6, HORIZON + 26, 9, 4, 0, 0, Math.PI * 2); ctx.fill();
    }
    const bx = 1128; const by = HORIZON + 118 + Math.sin(g.time * 1.05) * 2.4;
    ctx.fillStyle = 'rgba(16,24,32,0.92)';
    ctx.beginPath();
    ctx.moveTo(bx - 78, by - 12);
    ctx.quadraticCurveTo(bx, by + 26, bx + 82, by - 14);
    ctx.lineTo(bx + 62, by - 22);
    ctx.quadraticCurveTo(bx, by - 6, bx - 58, by - 20);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(16,24,32,0.92)';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(bx + 30, by - 18); ctx.lineTo(bx + 74, by + 16); ctx.stroke();
  }
}

function drawDockAndAngler(ctx, g, pal) {
  const wood = '#4a3826';
  const woodDark = '#33261a';
  // Pilings into the water, then the plank deck the angler sits on.
  ctx.fillStyle = woodDark;
  for (const px of [36, 150, 268, 386]) ctx.fillRect(px, DOCK_Y + 8, 17, H - DOCK_Y);
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.fillRect(0, DOCK_Y + 22, 452, 10);
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 ? wood : '#54402c';
    ctx.fillRect(i * 57, DOCK_Y, 55, 17);
  }
  ctx.fillStyle = 'rgba(255,205,150,0.20)';
  ctx.fillRect(0, DOCK_Y, 452, 3);
  // Bucket, tackle box, and the lantern post at the dock's end.
  ctx.fillStyle = '#5c6a72';
  ctx.beginPath();
  ctx.moveTo(196, DOCK_Y - 30); ctx.lineTo(232, DOCK_Y - 30);
  ctx.lineTo(227, DOCK_Y); ctx.lineTo(201, DOCK_Y);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#39434a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(214, DOCK_Y - 30, 17, Math.PI, 0); ctx.stroke();
  if (g.log.length) {
    const top = g.log[g.log.length - 1];
    drawFish(ctx, top.species, 214, DOCK_Y - 34, 44, { rot: -0.5, t: g.time });
  }
  ctx.fillStyle = '#6e4a2f';
  ctx.fillRect(96, DOCK_Y - 24, 56, 24);
  ctx.fillStyle = '#54382a';
  ctx.fillRect(96, DOCK_Y - 24, 56, 7);
  ctx.fillStyle = '#c9a45c';
  ctx.fillRect(118, DOCK_Y - 19, 12, 8);

  const postX = 424;
  ctx.fillStyle = woodDark;
  ctx.fillRect(postX, DOCK_Y - 118, 9, 118);
  ctx.fillRect(postX, DOCK_Y - 118, 34, 7);
  if (g.gear.lantern) {
    const lx = postX + 30; const ly = DOCK_Y - 92;
    const flicker = 0.9 + Math.sin(g.time * 9.3) * 0.05 + Math.sin(g.time * 23.7) * 0.05;
    const halo = ctx.createRadialGradient(lx, ly, 2, lx, ly, 215 * flicker);
    halo.addColorStop(0, 'rgba(255,196,110,0.55)');
    halo.addColorStop(0.4, 'rgba(255,166,80,0.20)');
    halo.addColorStop(1, 'rgba(255,150,70,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(lx, ly, 215 * flicker, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#2c2118'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(lx, DOCK_Y - 111); ctx.lineTo(lx, ly - 17); ctx.stroke();
    ctx.fillStyle = '#2c2118';
    ctx.fillRect(lx - 11, ly - 18, 22, 5);
    ctx.fillRect(lx - 11, ly + 13, 22, 5);
    ctx.fillStyle = '#ffd98f';
    ctx.beginPath(); ctx.ellipse(lx, ly, 8.5, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff3cf';
    ctx.beginPath(); ctx.ellipse(lx, ly + 2, 4, 7.5, 0, 0, Math.PI * 2); ctx.fill();
    // Its reflection trembles on the water below the dock end.
    for (let i = 0; i < 22; i++) {
      const yy = DOCK_Y + 34 + i * 8;
      const len = 12 + Math.sin(g.time * 3 + i * 1.9) * 7 + i * 0.7;
      ctx.strokeStyle = `rgba(255,190,110,${0.3 - i * 0.011})`;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(lx - len / 2, yy); ctx.lineTo(lx + len / 2, yy); ctx.stroke();
    }
  }

  drawAngler(ctx, g);
}

// The fisher: seated silhouette, hat, and a rod whose bend is the fight.
export function rodTip(g) {
  const bend = g.phase === 'fight' && g.fight ? g.fight.tension / 100 : 0;
  const chargePull = g.phase === 'charge' ? g.charge / 100 : 0;
  const baseX = ANGLER_X + 34;
  const baseY = DOCK_Y - 96;
  const tipX = baseX + 196 - bend * 46 - chargePull * 34;
  const tipY = baseY - 118 + bend * 58 + chargePull * 66;
  return { baseX, baseY, tipX, tipY, bend };
}

function drawAngler(ctx, g) {
  const x = ANGLER_X;
  const seatY = DOCK_Y;
  const ink = '#141c26';
  const breathe = Math.sin(g.time * 1.4) * 1.6;
  ctx.fillStyle = ink;
  ctx.strokeStyle = ink;
  ctx.lineCap = 'round';
  // Legs dangling off the dock edge, one boot swinging slow.
  ctx.lineWidth = 15;
  ctx.beginPath(); ctx.moveTo(x - 6, seatY - 34); ctx.lineTo(x + 30, seatY - 26); ctx.lineTo(x + 34, seatY + 34); ctx.stroke();
  const swing = Math.sin(g.time * 0.9) * 7;
  ctx.beginPath(); ctx.moveTo(x - 22, seatY - 32); ctx.lineTo(x + 8, seatY - 20); ctx.lineTo(x + 6 + swing, seatY + 40); ctx.stroke();
  ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(x + 34, seatY + 34); ctx.lineTo(x + 52, seatY + 38); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 6 + swing, seatY + 40); ctx.lineTo(x + 24 + swing, seatY + 44); ctx.stroke();
  // Torso leaning a touch into the evening.
  ctx.beginPath();
  ctx.moveTo(x - 30, seatY - 30);
  ctx.quadraticCurveTo(x - 38, seatY - 92 + breathe, x - 12, seatY - 116 + breathe);
  ctx.quadraticCurveTo(x + 18, seatY - 122 + breathe, x + 24, seatY - 88);
  ctx.quadraticCurveTo(x + 26, seatY - 48, x + 12, seatY - 28);
  ctx.closePath(); ctx.fill();
  // Head and the wide hat every lake regular owns.
  ctx.beginPath(); ctx.arc(x + 2, seatY - 134 + breathe, 17, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x + 2, seatY - 146 + breathe, 34, 7, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x + 2, seatY - 152 + breathe, 19, 11, 0, Math.PI, 0); ctx.fill();
  // Arms to the rod grip; the far arm works the reel during a fight.
  const { baseX, baseY } = rodTip(g);
  ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(x + 14, seatY - 104 + breathe); ctx.lineTo(baseX, baseY + 6); ctx.stroke();
  const reelTurn = g.phase === 'fight' && g.fight && g.fight.reeling ? g.time * 9 : 0.6;
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(x + 8, seatY - 92 + breathe);
  ctx.lineTo(baseX - 16 + Math.cos(reelTurn) * 9, baseY + 26 + Math.sin(reelTurn) * 9);
  ctx.stroke();
  // The rod itself: a tapered curve, graphite-dark with a pale tip.
  const { tipX, tipY, bend } = rodTip(g);
  const midX = (baseX + tipX) / 2 + 16 - bend * 8;
  const midY = (baseY + tipY) / 2 - 26 + bend * 30;
  ctx.strokeStyle = '#1d2733';
  ctx.lineWidth = 5.5;
  ctx.beginPath(); ctx.moveTo(baseX - 22, baseY + 18);
  ctx.quadraticCurveTo(midX, midY, tipX, tipY); ctx.stroke();
  ctx.strokeStyle = g.gear.rod === 2 ? '#9fb6c9' : '#c9b48a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(lerp(midX, tipX, 0.55), lerp(midY, tipY, 0.55));
  ctx.quadraticCurveTo(lerp(midX, tipX, 0.82), lerp(midY, tipY, 0.82), tipX, tipY);
  ctx.stroke();
  // Reel: a small bright drum under the grip.
  ctx.fillStyle = '#8d9aa6';
  ctx.beginPath(); ctx.arc(baseX - 4, baseY + 20, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#39434d';
  ctx.beginPath(); ctx.arc(baseX - 4, baseY + 20, 5.5, 0, Math.PI * 2); ctx.fill();
}

function drawLineAndFloat(ctx, g) {
  const { tipX, tipY } = rodTip(g);
  const inWater = ['wait', 'bite', 'fight'].includes(g.phase);
  const casting = g.phase === 'cast';
  if (!inWater && !casting) return;
  const bx = g.bobber.x;
  const by = g.bobber.y + g.bobber.dip;
  const tension = g.phase === 'fight' && g.fight ? g.fight.tension : 18;
  // Sag vanishes as tension climbs; colour heats amber, then red.
  const sag = lerp(64, 4, clamp(tension / 100, 0, 1));
  const heat = g.phase === 'fight'
    ? (tension > 88 ? '#ff5348' : tension > 76 ? '#ffb84d' : '#e8eef4')
    : '#e8eef4';
  ctx.lineCap = 'round';
  // Dark under-stroke first so the line reads against sky and water.
  for (const [style, width] of [['rgba(10,16,24,0.75)', 3.4], [heat, 1.7]]) {
    ctx.strokeStyle = style;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.quadraticCurveTo((tipX + bx) / 2, Math.max(tipY, by) + sag, bx, by - 6);
    ctx.stroke();
  }
  if (g.phase === 'fight' && g.hooked) {
    // The fish shows itself under the surface, nearer as distance falls.
    const d = g.fight.distance / 100;
    const fx = lerp(ANGLER_X + 210, bx, 0.35 + d * 0.6);
    const fy = by + 30 + Math.sin(g.time * 3.1) * 7 + d * 16;
    const len = 74 + g.hooked.kg * 15;
    drawFish(ctx, g.hooked.species, fx, fy, len, {
      flip: true, rot: Math.sin(g.time * 2.3) * 0.16, t: g.time, alpha: 0.88,
    });
    // A V-wake where the line cuts the surface.
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 2;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(bx, by + 2);
      ctx.lineTo(bx + s * 44, by + 16 + Math.sin(g.time * 6 + s) * 2);
      ctx.stroke();
    }
  }
  if (g.phase !== 'fight') {
    // The float: red over white, riding its own small rings.
    const bob = Math.sin(g.time * 2.2 + bx * 0.01) * 2.2;
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(bx, by + 7 + bob, 15, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.translate(bx, by + bob);
    ctx.rotate(Math.sin(g.time * 1.8) * 0.08 + g.bobber.dip * 0.01);
    ctx.fillStyle = '#f2ede2';
    ctx.beginPath(); ctx.ellipse(0, 2, 8.5, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d63c30';
    ctx.beginPath(); ctx.ellipse(0, -3.5, 8.5, 6, 0, Math.PI, 0); ctx.fill();
    ctx.fillRect(-1.6, -19, 3.2, 12);
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath(); ctx.arc(0, -20, 3.6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

function drawEffects(ctx, g, pal) {
  for (const r of g.ripples) {
    const t = r.age / r.life;
    ctx.strokeStyle = `rgba(235,245,255,${(0.55 * (1 - t)).toFixed(3)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, 6 + t * r.max, (6 + t * r.max) * 0.3, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(230,244,255,0.9)';
  for (const s of g.splashes) {
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
  }
  if (g.leap) {
    const L = g.leap;
    drawFish(ctx, L.sp, L.x, L.y, L.len, {
      rot: Math.atan2(L.vy, L.vx) * 0.82, flip: L.vx < 0, t: g.time,
    });
  }
  // Fireflies own the last hour: slow green-gold drift over dock and reeds.
  if (pal.night > 0.25) {
    for (const f of g.fireflies) {
      const a = pal.night * Math.pow(Math.max(0, Math.sin(g.time * f.blink + f.phase)), 3);
      if (a < 0.03) continue;
      const fx = f.x + Math.sin(g.time * f.drift + f.phase) * 26;
      const fy = f.y + Math.cos(g.time * f.drift * 0.8 + f.phase * 2) * 15;
      const glow = ctx.createRadialGradient(fx, fy, 0, fx, fy, 13);
      glow.addColorStop(0, `rgba(214,255,150,${(0.85 * a).toFixed(3)})`);
      glow.addColorStop(1, 'rgba(214,255,150,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(fx, fy, 13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = `rgba(240,255,200,${a.toFixed(3)})`;
      ctx.beginPath(); ctx.arc(fx, fy, 1.9, 0, Math.PI * 2); ctx.fill();
    }
  }
}

export function drawScene(ctx, g) {
  const pal = paletteAt(g.clock / 60);
  ctx.save();
  if (g.shake > 0) {
    ctx.translate((Math.random() - 0.5) * g.shake, (Math.random() - 0.5) * g.shake);
  }
  drawSky(ctx, g, pal);
  drawWater(ctx, g, pal);
  drawSpotProps(ctx, g, pal);
  drawEffects(ctx, g, pal);
  drawDockAndAngler(ctx, g, pal);
  drawLineAndFloat(ctx, g);
  ctx.restore();
  return pal;
}



