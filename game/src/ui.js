// Duskwater — interface painted on the same canvas: a quiet HUD, the
// cast and tension bars the whole game is read through, the catch log,
// the tackle shop, and the card every landed fish earns.

import {
  W, H, SPOTS, SHOP, GOLD_CENTER, clamp, lerp, clockText,
  bucketValue, speciesSeen, feedingNow, rodBonus,
} from './world.js';
import { drawFish } from './fishart.js';

const INK = '#f4ecd9';
const DIM = 'rgba(244,236,217,0.72)';
const PANEL = 'rgba(13,22,33,0.88)';
const GOLD = '#ffd76a';

function panel(ctx, x, y, w, h, r = 14) {
  ctx.fillStyle = PANEL;
  ctx.strokeStyle = 'rgba(255,215,106,0.35)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill(); ctx.stroke();
}
function text(ctx, s, x, y, size, color = INK, align = 'left', weight = 600) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}
function sans(ctx, s, x, y, size, color = INK, align = 'left', weight = 600) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px 'Segoe UI', system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function drawHud(ctx, g) {
  // Title block, top left, over a soft shadow so it survives bright sky.
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 10;
  text(ctx, 'DUSKWATER', 30, 38, 34, INK, 'left', 700);
  sans(ctx, 'one evening on Lake Miren', 32, 66, 14.5, DIM, 'left', 500);
  ctx.restore();

  // Clock with a small sun-to-moon arc, top centre.
  const cx = W / 2;
  panel(ctx, cx - 108, 16, 216, 58, 16);
  text(ctx, clockText(g.clock), cx, 40, 30, INK, 'center', 700);
  const frac = clamp((g.clock - 17 * 60) / 300, 0, 1);
  ctx.strokeStyle = 'rgba(255,215,106,0.5)';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(cx, 66, 62, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
  const ang = lerp(Math.PI * 1.08, Math.PI * 1.92, frac);
  const dotX = cx + Math.cos(ang) * 62;
  const dotY = 66 + Math.sin(ang) * 62;
  ctx.fillStyle = frac < 0.55 ? '#ffcf7d' : '#e8ecf6';
  ctx.beginPath(); ctx.arc(dotX, dotY, 5, 0, Math.PI * 2); ctx.fill();
  sans(ctx, g.over ? 'the evening is over' : '17:00 → 22:00', cx, 62, 11.5, DIM, 'center', 500);

  // Coins and bucket, top right.
  panel(ctx, W - 292, 16, 262, 58, 16);
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.arc(W - 262, 36, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a6414';
  ctx.font = '700 12px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('c', W - 262, 37);
  text(ctx, `${g.coins} coins`, W - 244, 36, 21, INK, 'left', 700);
  sans(ctx, `bucket ${bucketValue(g)}c · ${g.log.length} fish · ${speciesSeen(g)}/8 species`,
    W - 262, 60, 13, DIM, 'left', 500);

  // Spot tabs under the title.
  SPOTS.forEach((spot, i) => {
    const x = 30 + i * 176;
    const active = g.spot === i;
    ctx.fillStyle = active ? 'rgba(255,190,90,0.92)' : 'rgba(13,22,33,0.66)';
    ctx.strokeStyle = active ? GOLD : 'rgba(244,236,217,0.3)';
    ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.roundRect(x, 88, 164, 40, 11); ctx.fill(); ctx.stroke();
    sans(ctx, `${spot.key}  ${spot.name}`, x + 82, 104, 15, active ? '#2c1e08' : INK, 'center', 700);
    sans(ctx, spot.depth, x + 82, 120, 11, active ? 'rgba(44,30,8,0.75)' : DIM, 'center', 500);
  });

  // One honest line: who is feeding here, and what you are holding.
  const feeding = feedingNow(g).slice(0, 3).map((e) => e.sp.name).join(' · ');
  const gearBits = [rodBonus(g).label];
  if (g.gear.glowBait) gearBits.push('Glow Bait');
  if (g.gear.lantern) gearBits.push('Lantern lit');
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 7;
  sans(ctx, `feeding at ${SPOTS[g.spot].name}: ${feeding || 'nothing — try another spot or hour'}`,
    32, 150, 14.5, INK, 'left', 600);
  sans(ctx, gearBits.join('  ·  '), 32, 172, 13, DIM, 'left', 500);
  ctx.restore();

  // Controls, bottom centre, small and complete.
  panel(ctx, W / 2 - 430, H - 44, 860, 34, 12);
  sans(ctx,
    'SPACE cast / hook / reel   ·   1 2 3 spot   ·   L log   ·   B shop   ·   S sell bucket   ·   M ' +
    (g.muted ? 'unmute' : 'mute'),
    W / 2, H - 27, 14, DIM, 'center', 600);
}

function barShell(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(10,17,26,0.82)';
  ctx.strokeStyle = 'rgba(244,236,217,0.4)';
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fill(); ctx.stroke();
}

function drawCastBar(ctx, g) {
  const w = 520; const x = W / 2 - w / 2; const y = H - 118;
  const { goldHalf } = rodBonus(g);
  sans(ctx, 'release inside the gold to cast far and sweet', W / 2, y - 22, 15, INK, 'center', 600);
  barShell(ctx, x, y, w, 26);
  // Zones: weak, fair, gold, overcooked.
  const zone = (from, to, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x + (from / 100) * w, y + 3, ((to - from) / 100) * w, 20);
  };
  zone(0, GOLD_CENTER - goldHalf - 18, 'rgba(120,150,180,0.55)');
  zone(GOLD_CENTER - goldHalf - 18, GOLD_CENTER - goldHalf, 'rgba(150,190,140,0.7)');
  zone(GOLD_CENTER - goldHalf, GOLD_CENTER + goldHalf, 'rgba(255,196,64,0.95)');
  zone(GOLD_CENTER + goldHalf, 100, 'rgba(214,92,64,0.8)');
  const px = x + (g.charge / 100) * w;
  ctx.fillStyle = '#fff7e0';
  ctx.strokeStyle = '#2c1e08'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(px - 5, y - 6, 10, 38, 4); ctx.fill(); ctx.stroke();
}

function drawTension(ctx, g) {
  const f = g.fight;
  if (!f) return;
  const w = 560; const x = W / 2 - w / 2; const y = H - 122;
  // The prompt is the lesson: it changes with the state of the line.
  let prompt; let color = INK;
  if (f.surgeWarn > 0) { prompt = 'BRACE!  it is about to run — ease off'; color = '#ffb84d'; }
  else if (f.surging > 0) { prompt = 'EASE!  let it run, keep the line alive'; color = '#ff8a70'; }
  else if (f.tension > 82) { prompt = 'EASE!  the line is about to part'; color = '#ff8a70'; }
  else if (f.tension < 22) { prompt = 'REEL NOW  slack line loses fish'; color = '#a8e6ff'; }
  else if (f.tension >= 35 && f.tension <= 76) { prompt = 'REEL  —  perfect tension, gaining line'; color = '#b8f0b0'; }
  else { prompt = 'REEL  —  hold SPACE, ride the green'; }
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.65)'; ctx.shadowBlur = 8;
  sans(ctx, prompt, W / 2, y - 26, 19, color, 'center', 800);
  ctx.restore();
  barShell(ctx, x, y, w, 24);
  const zone = (from, to, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(x + (from / 100) * w, y + 3, ((to - from) / 100) * w, 18);
  };
  zone(0, 22, 'rgba(110,170,220,0.65)');      // slack: escape country
  zone(22, 35, 'rgba(150,190,140,0.55)');
  zone(35, 76, 'rgba(96,205,110,0.9)');       // green: line truly gained
  zone(76, 88, 'rgba(255,184,77,0.9)');       // amber: no gain, danger
  zone(88, 100, 'rgba(255,83,72,0.95)');      // red: overload, will snap
  const px = x + (clamp(f.tension, 0, 100) / 100) * w;
  ctx.fillStyle = '#fff7e0';
  ctx.strokeStyle = '#1c1410'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(px - 5, y - 6, 10, 36, 4); ctx.fill(); ctx.stroke();
  // Distance-to-dock as a slim second bar with a fish glyph riding it.
  const dy = y + 36;
  barShell(ctx, x, dy, w, 13);
  ctx.fillStyle = 'rgba(140,210,240,0.85)';
  ctx.beginPath();
  ctx.roundRect(x + 2, dy + 2, (w - 4) * (1 - clamp(f.distance, 0, 100) / 100), 9, 5);
  ctx.fill();
  sans(ctx, 'dock', x + 4, dy + 24, 11.5, DIM, 'left', 600);
  sans(ctx, `${Math.max(0, f.distance).toFixed(0)} m of line out`, x + w, dy + 24, 11.5, DIM, 'right', 600);
  if (g.hooked) {
    drawFish(ctx, g.hooked.species, x + (clamp(f.distance, 0, 100) / 100) * w, dy + 7, 40,
      { flip: true, t: g.time });
  }
}

function drawBitePrompt(ctx, g) {
  const bx = g.bobber.x; const by = g.bobber.y + g.bobber.dip;
  const frac = clamp(g.biteLeft / g.biteWindow, 0, 1);
  // Shrinking ring: when it closes, the fish is gone.
  ctx.strokeStyle = 'rgba(10,16,24,0.7)';
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(bx, by - 58, 30, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = frac > 0.35 ? '#ffd76a' : '#ff5348';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(bx, by - 58, 30, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
  ctx.stroke();
  const pulse = 1 + Math.sin(g.time * 14) * 0.14;
  ctx.save();
  ctx.translate(bx, by - 58);
  ctx.scale(pulse, pulse);
  text(ctx, '!', 0, 2, 44, '#ff5348', 'center', 800);
  ctx.restore();
  panel(ctx, W / 2 - 170, H - 138, 340, 52, 14);
  sans(ctx, '[ SPACE ]  HOOK!', W / 2, H - 112, 25, '#ffd76a', 'center', 800);
}

function drawNote(ctx, g) {
  if (!g.note) return;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 9;
  const color = g.noteKind === 'bad' ? '#ff9a8a' : g.noteKind === 'good' ? '#b8f0b0' : INK;
  sans(ctx, g.note, W / 2, 108, 19, color, 'center', 700);
  ctx.restore();
}

function drawIdleHint(ctx, g) {
  if (g.phase !== 'idle' || g.panel || g.over) return;
  const pulse = 0.72 + Math.sin(g.time * 2.6) * 0.28;
  ctx.save();
  ctx.globalAlpha = pulse;
  panel(ctx, W / 2 - 240, H - 140, 480, 54, 15);
  sans(ctx, 'hold SPACE to charge your cast', W / 2, H - 113, 20, INK, 'center', 700);
  ctx.restore();
  if (g.phase === 'idle' && g.log.length === 0) {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.65)'; ctx.shadowBlur = 8;
    sans(ctx, 'land fish, sell the bucket, buy better gear — the koi is out there',
      W / 2, H - 168, 15, DIM, 'center', 600);
    ctx.restore();
  }
}

function drawCatchCard(ctx, g) {
  const c = g.card;
  if (!c) return;
  const w = 470; const h = 252;
  const x = W / 2 - w / 2;
  const rise = clamp(g.phaseT / 0.45, 0, 1);
  const y = lerp(H - 60, H / 2 - h / 2 - 30, 1 - Math.pow(1 - rise, 3));
  panel(ctx, x, y, w, h, 20);
  ctx.strokeStyle = c.species.glow ? 'rgba(255,215,106,0.9)' : 'rgba(255,215,106,0.35)';
  ctx.lineWidth = c.species.glow ? 2.6 : 1.4;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 20); ctx.stroke();
  sans(ctx, c.species.glow ? '★ A RARE ONE ★' : 'LANDED!', W / 2, y + 34, 16, GOLD, 'center', 800);
  // The fish itself, big, still dripping imaginary water.
  const swim = Math.sin(g.time * 3.2) * 7;
  drawFish(ctx, c.species, W / 2 + swim, y + 104, 252, { t: g.time });
  text(ctx, c.species.name, W / 2, y + 168, 31, INK, 'center', 700);
  sans(ctx, `${c.kg.toFixed(1)} kg  ·  ${SPOTS[c.spot].name}  ·  ${clockText(c.clock)}`,
    W / 2, y + 198, 16, DIM, 'center', 600);
  sans(ctx, `worth ${c.coins} coins in the bucket`, W / 2, y + 224, 16.5, GOLD, 'center', 700);
  sans(ctx, `“${c.species.blurb}”`, W / 2, y + h + 24, 15, INK, 'center', 500);
}

function drawLog(ctx, g) {
  const w = 760;
  const rows = Math.max(g.log.length, 1);
  const h = 128 + rows * 46 + 30;
  const x = W / 2 - w / 2;
  const y = Math.max(64, H / 2 - h / 2);
  ctx.fillStyle = 'rgba(6,10,17,0.55)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, x, y, w, h, 20);
  text(ctx, 'Catch Log', x + 34, y + 40, 30, INK, 'left', 700);
  sans(ctx, 'L to close', x + w - 34, y + 40, 14, DIM, 'right', 600);
  const total = bucketValue(g);
  sans(ctx, `${g.log.length} LANDED  ·  ${total} COINS IN BUCKET  ·  ${speciesSeen(g)}/8 SPECIES`,
    x + 34, y + 76, 17, GOLD, 'left', 800);
  ctx.strokeStyle = 'rgba(255,215,106,0.3)';
  ctx.beginPath(); ctx.moveTo(x + 30, y + 96); ctx.lineTo(x + w - 30, y + 96); ctx.stroke();
  if (!g.log.length) {
    sans(ctx, 'Nothing yet. The lake is patient; be patient back.',
      W / 2, y + 140, 17, DIM, 'center', 500);
    return;
  }
  const best = Math.max(...g.log.map((f) => f.coins));
  g.log.forEach((f, i) => {
    const ry = y + 122 + i * 46;
    const latest = i === g.log.length - 1;
    if (latest) {
      ctx.fillStyle = 'rgba(255,205,100,0.14)';
      ctx.beginPath(); ctx.roundRect(x + 18, ry - 21, w - 36, 42, 10); ctx.fill();
    }
    drawFish(ctx, f.species, x + 86, ry, 78, { t: g.time + i });
    sans(ctx, f.species.name, x + 132, ry, 17.5, INK, 'left', 700);
    sans(ctx, `${f.kg.toFixed(1)} kg`, x + 330, ry, 15.5, DIM, 'left', 600);
    sans(ctx, SPOTS[f.spot].name, x + 420, ry, 15.5, DIM, 'left', 600);
    sans(ctx, clockText(f.clock), x + 566, ry, 15.5, DIM, 'left', 600);
    sans(ctx, `${f.coins}c`, x + w - 92, ry, 17, GOLD, 'right', 800);
    if (f.coins === best && g.log.length > 1) {
      sans(ctx, '★ best', x + w - 34, ry, 13.5, GOLD, 'right', 800);
    }
    if (latest) sans(ctx, 'new', x + 132, ry - 17, 11, GOLD, 'left', 800);
  });
  sans(ctx, `press S to sell the whole bucket for ${total} coins`,
    W / 2, y + h - 24, 14.5, DIM, 'center', 600);
}

function drawShop(ctx, g) {
  const w = 700; const h = 430;
  const x = W / 2 - w / 2; const y = H / 2 - h / 2;
  ctx.fillStyle = 'rgba(6,10,17,0.55)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, x, y, w, h, 20);
  text(ctx, 'Tackle Shop', x + 34, y + 42, 30, INK, 'left', 700);
  sans(ctx, `you have ${g.coins} coins · B to close`, x + w - 34, y + 42, 15, GOLD, 'right', 700);
  sans(ctx, 'the old dock keeper sells from a crate and trusts you completely',
    x + 34, y + 74, 14.5, DIM, 'left', 500);
  SHOP.forEach((item, i) => {
    const ry = y + 122 + i * 66;
    const owned = (item.id === 'cane' && g.gear.rod >= 1)
      || (item.id === 'graphite' && g.gear.rod >= 2)
      || (item.id === 'glowbait' && g.gear.glowBait)
      || (item.id === 'lantern' && g.gear.lantern);
    const afford = g.coins >= item.price;
    ctx.fillStyle = owned ? 'rgba(120,200,130,0.13)' : 'rgba(255,255,255,0.045)';
    ctx.beginPath(); ctx.roundRect(x + 24, ry - 28, w - 48, 56, 12); ctx.fill();
    sans(ctx, item.key, x + 52, ry, 20, owned ? '#9fe8a8' : GOLD, 'center', 800);
    sans(ctx, item.name, x + 84, ry - 11, 18.5, INK, 'left', 700);
    sans(ctx, item.desc, x + 84, ry + 14, 14, DIM, 'left', 500);
    sans(ctx, owned ? 'OWNED' : `${item.price}c`,
      x + w - 48, ry, 18, owned ? '#9fe8a8' : afford ? GOLD : '#ff9a8a', 'right', 800);
  });
  sans(ctx, `bucket holds ${bucketValue(g)}c of fish — press S to sell, then spend it here`,
    W / 2, y + h - 28, 14.5, DIM, 'center', 600);
}

function drawEveningOver(ctx, g) {
  ctx.fillStyle = 'rgba(5,9,16,0.62)';
  ctx.fillRect(0, 0, W, H);
  const w = 640; const h = 300;
  const x = W / 2 - w / 2; const y = H / 2 - h / 2;
  panel(ctx, x, y, w, h, 22);
  text(ctx, 'The Evening Is Over', W / 2, y + 56, 36, INK, 'center', 700);
  sans(ctx, '22:00 on Lake Miren. The fireflies keep the lake now.',
    W / 2, y + 96, 16, DIM, 'center', 500);
  const total = g.sold + bucketValue(g) + g.coins;
  sans(ctx, `${g.log.length} fish landed · ${speciesSeen(g)}/8 species · ${total} coins all told`,
    W / 2, y + 146, 19, GOLD, 'center', 800);
  const best = g.log.length ? g.log.reduce((a, b) => (b.coins > a.coins ? b : a)) : null;
  if (best) {
    drawFish(ctx, best.species, W / 2 - 150, y + 208, 130, { t: g.time });
    sans(ctx, `best of the night: ${best.species.name}, ${best.kg.toFixed(1)} kg, ${best.coins}c`,
      W / 2 + 40, y + 208, 16.5, INK, 'left', 600);
  }
  sans(ctx, 'press R to fish the evening again', W / 2, y + h - 34, 15.5, DIM, 'center', 700);
}

export function drawUi(ctx, g) {
  drawHud(ctx, g);
  drawNote(ctx, g);
  drawIdleHint(ctx, g);
  if (g.phase === 'charge') drawCastBar(ctx, g);
  if (g.phase === 'fight') drawTension(ctx, g);
  if (g.phase === 'bite') drawBitePrompt(ctx, g);
  if (g.phase === 'card') drawCatchCard(ctx, g);
  if (g.panel === 'log') drawLog(ctx, g);
  if (g.panel === 'shop') drawShop(ctx, g);
  if (g.over) drawEveningOver(ctx, g);
}


