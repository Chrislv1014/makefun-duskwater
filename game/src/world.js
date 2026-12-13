// Duskwater — world data: one evening, three spots, eight species.
// Everything the simulation needs to know about Lake Miren lives here;
// rendering and input read this module but never redefine its facts.

export const W = 1280;
export const H = 720;
export const HORIZON = 428;          // where sky hands over to water
export const DOCK_Y = 486;           // top face of the old dock planks
export const ANGLER_X = 292;         // the fisher never leaves the dock
export const EVENING_START = 17 * 60; // 17:00, first cast in golden light
export const EVENING_END = 22 * 60;   // 22:00, lanterns out, log closed

// A tiny deterministic generator so ?seed= screenshots stage identically
// on every machine, while an unseeded evening still surprises.
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => t * t * (3 - 2 * t);

// The three places a line can land. biteRate scales how soon something
// noses the float; depth is flavour the HUD and the water both use.
export const SPOTS = [
  {
    id: 'reed', key: '1', name: 'Reed Shallows', depth: '1.2 m',
    note: 'warm shallows, quick small mouths', biteRate: 1.25,
    castMin: 560, castMax: 900,
  },
  {
    id: 'dock', key: '2', name: 'Old Dock', depth: '3.4 m',
    note: 'pilings and shade, the honest middle', biteRate: 1.0,
    castMin: 600, castMax: 1010,
  },
  {
    id: 'deep', key: '3', name: 'Deep Channel', depth: '8.0 m',
    note: 'cold dark water, slow and heavy', biteRate: 0.72,
    castMin: 680, castMax: 1120,
  },
];

// Eight species. hours = [first, last] feeding hour (24h, may pass 22);
// spots = relative weight at [reed, dock, deep]; window = seconds the
// float stays down once the true bite comes; power drives the fight.
export const SPECIES = [
  {
    id: 'roach', name: 'Common Roach', shape: 'deep', hours: [17, 20.5],
    spots: [5, 3, 1], kg: [0.2, 0.9], coinsPerKg: 26, power: 0.35,
    window: 1.15, body: '#c8b280', belly: '#efe3c2', fin: '#b4552d', eye: '#20242a',
    blurb: 'the lake paying small change',
  },
  {
    id: 'perch', name: 'Miren Perch', shape: 'deep', hours: [17, 21],
    spots: [3, 5, 2], kg: [0.4, 1.6], coinsPerKg: 38, power: 0.55,
    window: 1.0, body: '#7d9b4e', belly: '#e6e2b8', fin: '#c96a2e', eye: '#1c2016',
    stripes: true, blurb: 'striped, spiny, always hungry at dusk',
  },
  {
    id: 'bream', name: 'Silver Bream', shape: 'deep', hours: [17.5, 21.5],
    spots: [2, 4, 3], kg: [0.8, 2.8], coinsPerKg: 34, power: 0.6,
    window: 1.25, body: '#b9c4c9', belly: '#f2f4ef', fin: '#7e8b91', eye: '#232a2e',
    blurb: 'a slow silver plate that turns sideways',
  },
  {
    id: 'trout', name: 'Dusk Trout', shape: 'long', hours: [18, 20.5],
    spots: [2, 3, 4], kg: [0.7, 2.4], coinsPerKg: 58, power: 0.9,
    window: 0.72, body: '#8a7a5c', belly: '#f0dfba', fin: '#6e5a3e', eye: '#201a12',
    spots2: '#c96a4a', blurb: 'leaps first, thinks later',
  },
  {
    id: 'pike', name: 'Reed Pike', shape: 'long', hours: [17, 19.5],
    spots: [5, 2, 1], kg: [1.2, 4.5], coinsPerKg: 46, power: 1.15,
    window: 0.85, body: '#5f7a4a', belly: '#dfe3b9', fin: '#47603a', eye: '#141a10',
    blurb: 'a green torpedo asleep in the reeds',
  },
  {
    id: 'catfish', name: 'Moon Catfish', shape: 'catfish', hours: [19.5, 22.5],
    spots: [0.4, 2, 5], kg: [2.0, 7.5], coinsPerKg: 44, power: 1.35,
    window: 1.35, body: '#4c5a6b', belly: '#c9cfd4', fin: '#39434f', eye: '#10141a',
    blurb: 'whiskers tasting the dark for you',
  },
  {
    id: 'eel', name: 'Lantern Eel', shape: 'eel', hours: [20, 22.5],
    spots: [1, 2, 4], kg: [0.5, 1.8], coinsPerKg: 84, power: 0.95,
    window: 0.62, body: '#3e6b6b', belly: '#bfe8d8', fin: '#2c4f4f', eye: '#0e1a1a',
    glow: '#7dffd4', blurb: 'it carries its own small lamp',
  },
  {
    id: 'koi', name: 'Golden Koi', shape: 'deep', hours: [18.5, 22.5],
    spots: [0.5, 1, 2.2], kg: [0.6, 3.2], coinsPerKg: 120, power: 1.05,
    window: 0.8, body: '#e8a83c', belly: '#ffe9b0', fin: '#c97a24', eye: '#2a1c08',
    glow: '#ffd76a', blurb: 'the rumour every evening is about',
  },
];
export const speciesById = (id) => SPECIES.find((s) => s.id === id);

// The tackle shop. Rods widen the golden cast zone and stretch the bite
// window; glow bait calls night feeders early; the lantern is light.
export const SHOP = [
  { key: '4', id: 'cane', name: 'Split-Cane Rod', price: 60, desc: 'gold zone +6 · window +15%' },
  { key: '5', id: 'graphite', name: 'Graphite Rod', price: 160, desc: 'gold zone +13 · window +35%' },
  { key: '6', id: 'glowbait', name: 'Glow Bait', price: 45, desc: 'night fish feed an hour early' },
  { key: '7', id: 'lantern', name: 'Dock Lantern', price: 80, desc: 'a warm pool of light on the dock' },
];

export function freshState(seed) {
  return {
    rng: makeRng(seed),
    seed,
    time: 0,                    // seconds since the page opened
    clock: EVENING_START,       // minutes into the evening
    over: false,
    spot: 1,                    // start on the Old Dock
    coins: 25,                  // enough to feel poor, not stuck
    gear: { rod: 0, glowBait: false, lantern: false },
    log: [],                    // landed fish, oldest first
    sold: 0,                    // coins banked by selling the bucket
    phase: 'idle',              // idle|charge|cast|wait|bite|fight|card|note
    phaseT: 0,                  // seconds inside the current phase
    charge: 0, chargeDir: 1,    // cast power, ping-ponging 0..100
    castQuality: 0,             // 0..1, how sweetly the cast landed
    bobber: { x: 820, y: HORIZON + 46, dip: 0, visible: false },
    ripples: [],                // expanding rings on the water
    splashes: [],               // droplets with gravity
    fireflies: [],
    nibbleAt: 0, nibblesLeft: 0, biteAt: 0,
    hooked: null,               // {species, kg, coins} once truly on
    fight: null,                // tension/distance/surge bookkeeping
    card: null,                 // the catch card currently shown
    note: '', noteKind: 'info', // transient one-line message
    panel: null,                // 'log' | 'shop' | null
    muted: false,
    leap: null,                 // a fish arcing out of the water {sp,x,y,vx,vy,rot}
    shake: 0,
  };
}

// Which species are feeding right now at this spot, best first. Glow bait
// lets night species start an hour before their printed hour.
export function feedingNow(g, spotIndex = g.spot) {
  const hour = g.clock / 60;
  const out = [];
  for (const sp of SPECIES) {
    const start = sp.hours[0] - (g.gear.glowBait && sp.hours[0] >= 19.5 ? 1 : 0);
    if (hour < start || hour > sp.hours[1]) continue;
    const w = sp.spots[spotIndex];
    if (w <= 0) continue;
    // Golden Koi stay a rumour: present, but weighted like a whisper.
    out.push({ sp, w: sp.id === 'koi' ? w * 0.16 : w });
  }
  return out.sort((a, b) => b.w - a.w);
}

// Roll the fish that will eventually take the bait: species by feeding
// weight, weight by a skewed roll so giants stay memorable, price from
// weight with a small rarity kicker for the glowing ones.
export function rollFish(g) {
  const table = feedingNow(g);
  if (!table.length) return null;
  const total = table.reduce((s, e) => s + e.w, 0);
  let r = g.rng() * total;
  let chosen = table[table.length - 1].sp;
  for (const e of table) { r -= e.w; if (r <= 0) { chosen = e.sp; break; } }
  const t = Math.pow(g.rng(), 1.6);
  const kg = Math.round(lerp(chosen.kg[0], chosen.kg[1], t) * 10) / 10;
  const kicker = chosen.glow ? 1.25 : 1;
  const coins = Math.max(3, Math.round(kg * chosen.coinsPerKg * kicker));
  return { species: chosen, kg, coins };
}

export const bucketValue = (g) => g.log.reduce((s, f) => s + f.coins, 0);
export const speciesSeen = (g) => new Set(g.log.map((f) => f.species.id)).size;

export function clockText(clock) {
  const m = Math.floor(clock);
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

// Rod bonuses in one place so HUD, cast and bite all agree.
export function rodBonus(g) {
  return [
    { goldHalf: 9, windowMul: 1, label: 'Old Willow Rod' },
    { goldHalf: 15, windowMul: 1.15, label: 'Split-Cane Rod' },
    { goldHalf: 22, windowMul: 1.35, label: 'Graphite Rod' },
  ][g.gear.rod];
}
export const GOLD_CENTER = 76; // sweet spot on the 0..100 charge bar

