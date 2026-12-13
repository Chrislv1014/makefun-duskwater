// Duskwater — the evening itself: input, phases, and the fight.
// Hold SPACE to charge, release in the gold; wait through false nibbles;
// hook on the true bite; then ride the tension green while the fish
// argues. Five hours of lake time pass in about six real minutes.

import {
  W, H, HORIZON, SPOTS, SHOP, GOLD_CENTER, clamp, lerp,
  freshState, rollFish, feedingNow, bucketValue, rodBonus, speciesById,
} from './world.js';
import { drawScene } from './render.js';
import { drawUi } from './ui.js';
import { sfx, setMuted } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('lake');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || Math.floor(Math.random() * 1e9);
const shot = params.get('shot');

let g = freshState(seed);
let spaceHeld = false;
let noteTimer = 0;
let hooted = false;

// Fireflies seeded once; they only show after dark.
for (let i = 0; i < 42; i++) {
  g.fireflies.push({
    x: 60 + g.rng() * (W - 120),
    y: HORIZON - 40 + g.rng() * 190,
    phase: g.rng() * 6.28,
    blink: 0.5 + g.rng() * 0.9,
    drift: 0.14 + g.rng() * 0.3,
  });
}

function say(msg, kind = 'info', seconds = 3.2) {
  g.note = msg;
  g.noteKind = kind;
  noteTimer = seconds;
}
function setPhase(phase) {
  g.phase = phase;
  g.phaseT = 0;
}
function ripple(x, y, max = 54, life = 1.6) {
  g.ripples.push({ x, y, max, life, age: 0 });
}
function splash(x, y, count, power = 1) {
  for (let i = 0; i < count; i++) {
    g.splashes.push({
      x: x + (g.rng() - 0.5) * 26,
      y,
      vx: (g.rng() - 0.5) * 150 * power,
      vy: -(60 + g.rng() * 190) * power,
      r: 1.4 + g.rng() * 2.6,
      age: 0,
    });
  }
}

// ---- casting ----------------------------------------------------------
function beginCharge() {
  if (g.over || g.panel) return;
  g.charge = 0;
  g.chargeDir = 1;
  setPhase('charge');
}
function releaseCast() {
  const { goldHalf } = rodBonus(g);
  const off = Math.abs(g.charge - GOLD_CENTER);
  g.castQuality = clamp(1 - off / 46, 0.08, 1);
  const spot = SPOTS[g.spot];
  const reach = clamp(g.charge / 100, 0.12, 1);
  g.bobber.x = lerp(spot.castMin - 120, spot.castMax, reach);
  g.bobber.y = HORIZON + 40 + reach * 66 + g.rng() * 22;
  g.bobber.dip = 0;
  g.bobber.visible = true;
  g.castFrom = { x: 522, y: 272 };
  g.castTargetX = g.bobber.x;
  g.castTargetY = g.bobber.y;
  g.castT = 0;
  setPhase('cast');
  sfx.cast();
}
function landCast() {
  const sweet = g.castQuality > 0.78;
  ripple(g.bobber.x, g.bobber.y + 4, sweet ? 78 : 52, 1.9);
  splash(g.bobber.x, g.bobber.y, sweet ? 16 : 9, sweet ? 0.8 : 0.55);
  sfx.plop(sweet);
  if (sweet) say('a sweet cast — something will notice that', 'good', 2.4);
  else if (g.castQuality < 0.35) say('a clumsy splash; the lake forgives slowly', 'bad', 2.4);
  // The fish is decided now, but it takes its time deciding back.
  g.pending = rollFish(g);
  const spot = SPOTS[g.spot];
  const base = g.pending ? 6.5 : 11;
  const wait = base / spot.biteRate / (0.55 + g.castQuality) * (0.7 + g.rng() * 0.7);
  g.biteAt = g.time + wait;
  g.nibblesLeft = g.pending ? 1 + Math.floor(g.rng() * 3) : 0;
  g.nibbleAt = g.time + wait * (0.3 + g.rng() * 0.3);
  setPhase('wait');
}

// ---- the bite ---------------------------------------------------------
function startBite() {
  if (!g.pending) { // nothing feeding: the float just sits, honestly
    say('nothing is feeding here now — try 1 / 2 / 3, or wait for dark', 'bad', 3.6);
    setPhase('idle');
    g.bobber.visible = false;
    return;
  }
  g.hooked = g.pending;
  g.pending = null;
  g.biteWindow = g.hooked.species.window * rodBonus(g).windowMul;
  g.biteLeft = g.biteWindow;
  g.bobber.dip = 15;
  ripple(g.bobber.x, g.bobber.y + 6, 66, 1.3);
  splash(g.bobber.x, g.bobber.y + 2, 10, 0.7);
  sfx.bite();
  setPhase('bite');
}
function hookFish() {
  const sp = g.hooked.species;
  g.fight = {
    tension: 46,
    distance: 62 + g.hooked.kg * 4.5,
    overload: 0,      // seconds spent in the red
    slack: 0,         // seconds spent too loose
    surgeWarn: 0,
    surging: 0,
    nextSurge: 2.2 + g.rng() * 2.6,
    reeling: false,
    clickAt: 0,
    strainAt: 0,
  };
  g.bobber.dip = 0;
  splash(g.bobber.x, g.bobber.y, 22, 1.1);
  sfx.hook();
  sfx.splash(sp.power > 1);
  say(`hooked — something ${sp.power > 1 ? 'heavy' : 'lively'} is on!`, 'good', 2.2);
  setPhase('fight');
}
function missBite() {
  sfx.slip();
  ripple(g.bobber.x, g.bobber.y + 4, 60, 1.6);
  say('too slow — the float pops back up, empty', 'bad');
  g.hooked = null;
  g.bobber.dip = 0;
  g.bobber.visible = false;
  setPhase('idle');
}

// ---- the fight --------------------------------------------------------
// Green tension gains line. Red gains nothing and cooks the line toward
// snapping. Slack lets the hook fall out. Surges are telegraphed: BRACE
// means stop reeling before the run, not during it.
function updateFight(dt) {
  const f = g.fight;
  const sp = g.hooked.species;
  f.reeling = spaceHeld;

  f.nextSurge -= dt;
  if (f.nextSurge <= 0 && f.surgeWarn <= 0 && f.surging <= 0) {
    f.surgeWarn = 0.85;
    f.nextSurge = 3.4 + g.rng() * 3.2 - sp.power * 0.7;
  }
  if (f.surgeWarn > 0) {
    f.surgeWarn -= dt;
    if (f.surgeWarn <= 0) {
      f.surging = 0.9 + sp.power * 0.35;
      splash(g.bobber.x, g.bobber.y, 18, 1.15);
      sfx.splash(true);
      // A trout sometimes shows the whole argument above the surface.
      if ((sp.id === 'trout' || sp.id === 'pike') && g.rng() < 0.55) {
        g.leap = {
          sp, x: g.bobber.x - 30, y: g.bobber.y - 6,
          vx: -190 - g.rng() * 90, vy: -330 - g.rng() * 70,
          len: 96 + g.hooked.kg * 16,
        };
      }
    }
  }
  const surging = f.surging > 0;
  if (surging) f.surging -= dt;

  // Tension: reeling loads the line, the fish loads it back.
  let dT = -26 * dt;                                   // natural give
  if (f.reeling) dT += (52 + sp.power * 9) * dt;
  dT += sp.power * 7.5 * dt;                           // the fish's opinion
  if (surging) dT += (46 + sp.power * 26) * dt;
  if (f.surgeWarn > 0) dT += 10 * dt;                  // it gathers itself
  f.tension = clamp(f.tension + dT, 0, 112);

  // Distance only truly falls inside the green.
  if (f.tension >= 35 && f.tension <= 76) {
    f.distance -= (f.reeling ? 13.5 : 4.5) * dt * (1.12 - sp.power * 0.16);
  } else if (f.tension > 76 && f.tension <= 88) {
    f.distance -= 1.6 * dt;                            // holding, barely
  }
  if (surging) f.distance += (7 + sp.power * 5) * dt;  // the run takes line
  if (f.tension < 22) f.distance += 3.2 * dt;          // drifting away loose

  // Failure clocks.
  f.overload = f.tension > 88 ? f.overload + dt : Math.max(0, f.overload - dt * 1.6);
  f.slack = f.tension < 16 ? f.slack + dt : Math.max(0, f.slack - dt * 2);
  if (f.overload > 1.15) return loseFish('snap');
  if (f.slack > 1.5) return loseFish('slip');
  if (f.distance >= 118) return loseFish('run');

  // Sound: ratchet clicks while gaining, creaks while straining.
  if (f.reeling && f.tension >= 35 && f.tension <= 88 && g.time > f.clickAt) {
    sfx.reelClick();
    f.clickAt = g.time + 0.09;
  }
  if (f.tension > 80 && g.time > f.strainAt) {
    sfx.strain((f.tension - 80) / 30);
    f.strainAt = g.time + 0.34;
  }
  if (g.rng() < dt * 2.2) ripple(g.bobber.x + (g.rng() - 0.5) * 60, g.bobber.y + 14, 40, 1.2);
  g.bobber.x = clamp(g.bobber.x + (surging ? 26 : -7) * dt, 560, 1140);

  if (f.distance <= 0) landFish();
}

function loseFish(how) {
  const name = g.hooked ? g.hooked.species.name : 'fish';
  if (how === 'snap') {
    sfx.snap();
    g.shake = 9;
    say(`the line parted — that ${name} keeps the fly and the story`, 'bad', 3.8);
  } else if (how === 'slip') {
    sfx.slip();
    say(`too much slack — the ${name} shook the hook free`, 'bad', 3.8);
  } else {
    sfx.splash(true);
    say(`it ran to the deep channel and was gone`, 'bad', 3.8);
  }
  splash(g.bobber.x, g.bobber.y, 20, 1.1);
  g.hooked = null;
  g.fight = null;
  g.bobber.visible = false;
  setPhase('idle');
}

function landFish() {
  const caught = {
    species: g.hooked.species,
    kg: g.hooked.kg,
    coins: g.hooked.coins,
    spot: g.spot,
    clock: g.clock,
  };
  g.log.push(caught);
  g.card = caught;
  g.hooked = null;
  g.fight = null;
  g.bobber.visible = false;
  splash(ANGLER_SPLASH_X, 500, 26, 1.25);
  sfx.landed(Boolean(caught.species.glow));
  setPhase('card');
}
const ANGLER_SPLASH_X = 470;

// ---- economy ----------------------------------------------------------
function sellBucket() {
  const value = bucketValue(g);
  if (!value) { say('the bucket is empty — land something first', 'bad', 2.6); sfx.deny(); return; }
  g.coins += value;
  g.sold += value;
  g.log = [];
  sfx.coin();
  say(`sold the bucket for ${value} coins`, 'good');
}
function buy(item) {
  const owned = (item.id === 'cane' && g.gear.rod >= 1)
    || (item.id === 'graphite' && g.gear.rod >= 2)
    || (item.id === 'glowbait' && g.gear.glowBait)
    || (item.id === 'lantern' && g.gear.lantern);
  if (owned) { say(`${item.name} is already yours`, 'info', 2.2); return; }
  if (item.id === 'graphite' && g.gear.rod < 1) {
    say('the keeper insists: cane before graphite', 'bad', 2.8); sfx.deny(); return;
  }
  if (g.coins < item.price) {
    say(`${item.name} costs ${item.price}c — the bucket can help (S)`, 'bad', 3); sfx.deny(); return;
  }
  g.coins -= item.price;
  if (item.id === 'cane') g.gear.rod = 1;
  if (item.id === 'graphite') g.gear.rod = 2;
  if (item.id === 'glowbait') g.gear.glowBait = true;
  if (item.id === 'lantern') g.gear.lantern = true;
  sfx.buy();
  say(`${item.name} — yours. fish accordingly.`, 'good');
}

// ---- input ------------------------------------------------------------
window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') e.preventDefault();
  if (e.repeat) return;
  const key = e.key.toLowerCase();
  if (e.code === 'Space') {
    spaceHeld = true;
    if (g.panel) { g.panel = null; return; }
    if (g.phase === 'idle') beginCharge();
    else if (g.phase === 'bite') hookFish();
    else if (g.phase === 'card' && g.phaseT > 0.7) { g.card = null; setPhase('idle'); }
    return;
  }
  if (key >= '1' && key <= '3' && ['idle', 'wait'].includes(g.phase)) {
    g.spot = Number(key) - 1;
    if (g.phase === 'wait') { setPhase('idle'); g.bobber.visible = false; g.pending = null; }
    sfx.ui();
    const feeding = feedingNow(g).slice(0, 2).map((f) => f.sp.name).join(' and ');
    say(`${SPOTS[g.spot].name} — ${SPOTS[g.spot].note}${feeding ? `; ${feeding} feeding` : ''}`, 'info', 3);
  } else if (key === 'l') {
    g.panel = g.panel === 'log' ? null : 'log';
    sfx.ui();
  } else if (key === 'b') {
    g.panel = g.panel === 'shop' ? null : 'shop';
    sfx.ui();
  } else if (key === 's') {
    sellBucket();
  } else if (key >= '4' && key <= '7') {
    buy(SHOP[Number(key) - 4]);
  } else if (key === 'm') {
    g.muted = !g.muted;
    setMuted(g.muted);
    say(g.muted ? 'quiet lake' : 'the lake sounds again', 'info', 1.8);
  } else if (key === 'r' && g.over) {
    location.reload();
  } else if (key === 'escape') {
    g.panel = null;
  }
});
window.addEventListener('keyup', (e) => {
  if (e.code !== 'Space') return;
  e.preventDefault();
  spaceHeld = false;
  if (g.phase === 'charge') releaseCast();
});
// Mouse mirrors space for trackpad anglers.
canvas.addEventListener('mousedown', () => {
  spaceHeld = true;
  if (g.phase === 'idle' && !g.panel) beginCharge();
  else if (g.phase === 'bite') hookFish();
  else if (g.phase === 'card' && g.phaseT > 0.7) { g.card = null; setPhase('idle'); }
});
window.addEventListener('mouseup', () => {
  if (spaceHeld && g.phase === 'charge') releaseCast();
  spaceHeld = false;
});

// ---- the evening clock and phase updates ------------------------------
function update(dt) {
  g.time += dt;
  g.phaseT += dt;
  if (!shot && !g.over) {
    g.clock += dt * (300 / 360); // 17:00→22:00 in six real minutes
    if (g.clock >= 22 * 60) {
      g.clock = 22 * 60;
      g.over = true;
      say('22:00 — last light gone, log closed', 'info', 5);
    }
    if (!hooted && g.clock > 20.6 * 60) { hooted = true; sfx.night(); }
  }
  if (noteTimer > 0) {
    noteTimer -= dt;
    if (noteTimer <= 0) g.note = '';
  }
  g.shake = Math.max(0, g.shake - dt * 26);

  for (const r of g.ripples) r.age += dt;
  g.ripples = g.ripples.filter((r) => r.age < r.life);
  for (const s of g.splashes) {
    s.age += dt;
    s.vy += 620 * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
  }
  g.splashes = g.splashes.filter((s) => s.age < 0.85);
  if (g.leap) {
    g.leap.vy += 780 * dt;
    g.leap.x += g.leap.vx * dt;
    g.leap.y += g.leap.vy * dt;
    if (g.leap.y > g.bobber.y + 16 && g.leap.vy > 0) {
      splash(g.leap.x, g.bobber.y + 8, 20, 1.1);
      ripple(g.leap.x, g.bobber.y + 10, 70, 1.5);
      sfx.splash(false);
      g.leap = null;
    }
  }

  switch (g.phase) {
    case 'charge':
      g.charge += g.chargeDir * dt * 88;
      if (g.charge >= 100) { g.charge = 100; g.chargeDir = -1; }
      if (g.charge <= 0) { g.charge = 0; g.chargeDir = 1; }
      break;
    case 'cast': {
      g.castT += dt / 0.85;
      const t = clamp(g.castT, 0, 1);
      const from = g.castFrom;
      g.bobber.x = lerp(from.x, g.castTargetX, t);
      g.bobber.y = lerp(from.y, g.castTargetY, t) - Math.sin(t * Math.PI) * 150;
      if (t >= 1) {
        g.bobber.y = g.castTargetY;
        landCast();
      }
      break;
    }
    case 'wait': {
      g.bobber.dip = Math.max(0, g.bobber.dip - dt * 30);
      if (g.nibblesLeft > 0 && g.time >= g.nibbleAt) {
        // A false signal: small ring, tiny dip. Do not strike at shadows.
        g.nibblesLeft--;
        g.nibbleAt = g.time + 0.9 + g.rng() * 1.6;
        g.bobber.dip = 5;
        ripple(g.bobber.x, g.bobber.y + 5, 34, 1.1);
        sfx.nibble();
      }
      if (g.time >= g.biteAt) startBite();
      break;
    }
    case 'bite':
      g.biteLeft -= dt;
      g.bobber.dip = 15 + Math.sin(g.time * 16) * 3;
      if (g.biteLeft <= 0) missBite();
      break;
    case 'fight':
      if (!shot) updateFight(dt);
      break;
    case 'card':
      if (g.phaseT > 4.2) { g.card = null; setPhase('idle'); }
      break;
    default:
      break;
  }
}

// Screenshot staging (?shot=…) poses real states; play is untouched.
if (shot) stageShot(g, shot, { setPhase, ripple, splash, speciesById });

let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  update(shot ? Math.min(dt, 1 / 60) : dt);
  drawScene(ctx, g);
  drawUi(ctx, g);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);


