// Duskwater — screenshot staging. ?shot=cover|bite|reel|log&seed=7 poses
// genuine game states (same phases, same HUD, same fight numbers) so the
// four handed-in frames show the game a player actually meets. The clock
// is frozen in shot mode; everything else still breathes.

import { HORIZON } from './world.js';

function entry(speciesById, id, kg, coins, spot, clock) {
  return { species: speciesById(id), kg, coins, spot, clock };
}

export function stageShot(g, shot, { setPhase, ripple, splash, speciesById }) {
  g.note = '';
  if (shot === 'cover') {
    // 18:24, golden hour: a dusk trout mid-leap, line tight, tension green.
    g.clock = 18 * 60 + 24;
    g.spot = 1;
    g.coins = 74;
    g.gear.rod = 1;
    g.log = [
      entry(speciesById, 'perch', 1.1, 42, 1, 17 * 60 + 41),
      entry(speciesById, 'bream', 1.9, 65, 1, 18 * 60 + 3),
    ];
    g.hooked = { species: speciesById('trout'), kg: 1.8, coins: 104 };
    g.fight = {
      tension: 58, distance: 44, overload: 0, slack: 0,
      surgeWarn: 0, surging: 0, nextSurge: 99, reeling: true,
      clickAt: 0, strainAt: 0,
    };
    g.bobber = { x: 884, y: HORIZON + 92, dip: 0, visible: true };
    g.leap = {
      sp: speciesById('trout'), x: 862, y: HORIZON - 40,
      vx: -150, vy: -60, len: 178,
    };
    ripple(884, HORIZON + 100, 84, 2.4);
    ripple(838, HORIZON + 96, 62, 2.1);
    splash(852, HORIZON + 88, 22, 1.15);
    splash(884, HORIZON + 94, 12, 0.8);
    setPhase('fight');
  } else if (shot === 'bite') {
    // 19:41, last colour: the float is down, the ring is closing.
    g.clock = 19 * 60 + 41;
    g.spot = 0;
    g.coins = 118;
    g.gear.rod = 1;
    g.log = [
      entry(speciesById, 'roach', 0.6, 16, 0, 17 * 60 + 36),
      entry(speciesById, 'perch', 1.3, 49, 0, 18 * 60 + 12),
      entry(speciesById, 'pike', 2.6, 120, 0, 19 * 60 + 5),
    ];
    g.hooked = { species: speciesById('trout'), kg: 1.4, coins: 81 };
    g.biteWindow = 0.83;
    g.biteLeft = 0.52;
    g.bobber = { x: 806, y: HORIZON + 84, dip: 16, visible: true };
    ripple(806, HORIZON + 92, 72, 1.8);
    ripple(806, HORIZON + 92, 42, 1.4);
    splash(806, HORIZON + 86, 12, 0.75);
    setPhase('bite');
  }

  else if (shot === 'reel') {
    // 21:18, full night on the Deep Channel: lantern lit, moon up,
    // a moon catfish bending the graphite rod into the amber.
    g.clock = 21 * 60 + 18;
    g.spot = 2;
    g.coins = 212;
    g.gear.rod = 2;
    g.gear.glowBait = true;
    g.gear.lantern = true;
    g.log = [
      entry(speciesById, 'bream', 2.2, 75, 1, 18 * 60 + 20),
      entry(speciesById, 'trout', 1.6, 93, 2, 19 * 60 + 47),
      entry(speciesById, 'eel', 1.1, 115, 2, 20 * 60 + 39),
    ];
    g.hooked = { species: speciesById('catfish'), kg: 5.4, coins: 238 };
    g.fight = {
      tension: 71, distance: 57, overload: 0, slack: 0,
      surgeWarn: 0.6, surging: 0, nextSurge: 99, reeling: false,
      clickAt: 0, strainAt: 0,
    };
    g.bobber = { x: 952, y: HORIZON + 84, dip: 0, visible: true };
    ripple(952, HORIZON + 92, 88, 2.3);
    ripple(905, HORIZON + 108, 56, 1.9);
    splash(940, HORIZON + 84, 16, 1.0);
    setPhase('fight');
  } else if (shot === 'log') {
    // 21:36, the bucket tells the evening: seven fish, seven species,
    // the golden koi on top, 443 coins waiting to be sold.
    g.clock = 21 * 60 + 36;
    g.spot = 2;
    g.coins = 96;
    g.gear.rod = 2;
    g.gear.glowBait = true;
    g.gear.lantern = true;
    g.log = [
      entry(speciesById, 'roach', 0.7, 18, 0, 17 * 60 + 32),
      entry(speciesById, 'perch', 1.1, 42, 0, 17 * 60 + 58),
      entry(speciesById, 'bream', 1.6, 55, 1, 18 * 60 + 27),
      entry(speciesById, 'trout', 1.2, 68, 1, 19 * 60 + 9),
      entry(speciesById, 'pike', 1.8, 84, 0, 19 * 60 + 38),
      entry(speciesById, 'eel', 0.7, 76, 2, 20 * 60 + 51),
      entry(speciesById, 'koi', 0.7, 100, 2, 21 * 60 + 22),
    ];
    g.panel = 'log';
    setPhase('idle');
  } else {
    // Unknown shot name: an honest idle evening at the dock.
    g.clock = 18 * 60 + 5;
    setPhase('idle');
  }
  g.phaseT = 1.2; // cards and prompts arrive already settled
}

