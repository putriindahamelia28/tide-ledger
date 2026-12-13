'use strict';
/* Tide Ledger — the twelve fish of the dawn dock, and the cast maths.
   Zones: 0 Shallows, 1 Reef, 2 Deep. Rarity: common / rare / legend. */
var TL = window.TL || {};

TL.ZONES = [
  { id: 'shallows', name: 'SHALLOWS', x0: 430, x1: 690, depth: 0.30 },
  { id: 'reef',     name: 'REEF',     x0: 700, x1: 960, depth: 0.55 },
  { id: 'deep',     name: 'DEEP',     x0: 970, x1: 1240, depth: 0.85 }
];

TL.SPECIES = [
  { id:'minnow',  name:'Dawn Minnow',   zone:0, rarity:'common', kg:[0.2,0.7],  pull:14, body:'#c8d8dc', fin:'#7fa3ad', pattern:'plain',  shape:0.55 },
  { id:'perch',   name:'Reed Perch',    zone:0, rarity:'common', kg:[0.5,1.4],  pull:20, body:'#d9b96a', fin:'#a97e2f', pattern:'stripes',shape:0.7 },
  { id:'goby',    name:'Sand Goby',     zone:0, rarity:'common', kg:[0.4,1.1],  pull:17, body:'#c99b72', fin:'#8a5f3c', pattern:'spots',  shape:0.62 },
  { id:'smelt',   name:'Glass Smelt',   zone:0, rarity:'rare',   kg:[0.8,1.9],  pull:26, body:'#a8d8e8', fin:'#5b93a8', pattern:'plain',  shape:0.6 },
  { id:'runner',  name:'Coral Runner',  zone:1, rarity:'common', kg:[1.2,3.0],  pull:34, body:'#e8836b', fin:'#b34a32', pattern:'stripes',shape:0.85 },
  { id:'bream',   name:'Lantern Bream', zone:1, rarity:'common', kg:[1.5,3.6],  pull:38, body:'#e8c85a', fin:'#b98a1e', pattern:'spots',  shape:0.95 },
  { id:'eel',     name:'Ribbon Eel',    zone:1, rarity:'rare',   kg:[1.0,2.8],  pull:44, body:'#6ba888', fin:'#35654c', pattern:'stripes',shape:0.45 },
  { id:'grouper', name:'Stone Grouper', zone:1, rarity:'rare',   kg:[3.0,6.5],  pull:52, body:'#8a7a68', fin:'#57483a', pattern:'spots',  shape:1.15 },
  { id:'hake',    name:'Abyss Hake',    zone:2, rarity:'common', kg:[2.5,5.5],  pull:48, body:'#7a8aa8', fin:'#46536e', pattern:'plain',  shape:1.0 },
  { id:'ray',     name:'Velvet Ray',    zone:2, rarity:'rare',   kg:[4.0,8.0],  pull:54, body:'#5a4a7a', fin:'#382c52', pattern:'spots',  shape:1.25 },
  { id:'marlin',  name:'Moon Marlin',   zone:2, rarity:'rare',   kg:[5.0,11.0], pull:60, body:'#3a6a9a', fin:'#1e4266', pattern:'stripes',shape:1.2 },
  { id:'bell',    name:'The Bellfish',  zone:2, rarity:'legend', kg:[9.0,15.0], pull:68, body:'#f0d060', fin:'#c09018', pattern:'spots',  shape:1.35 }
];

/* Seeded RNG so staging frames and the balance sim repeat exactly. */
TL.makeRng = function (seed) {
  var s = (seed >>> 0) || 1;
  return function () {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
};

/* Pick the fish that takes the bait in a zone. Bait level lifts rare and
   legend share; a plain cast is mostly commons, as a dawn dock should be. */
TL.rollSpecies = function (rng, zone, baitLevel) {
  var pool = TL.SPECIES.filter(function (f) { return f.zone === zone; });
  var weights = pool.map(function (f) {
    if (f.rarity === 'legend') return baitLevel >= 2 ? 3.2 : 0.7;
    if (f.rarity === 'rare') return 9 + baitLevel * 7;
    return 40;
  });
  var total = weights.reduce(function (a, b) { return a + b; }, 0);
  var r = rng() * total;
  for (var i = 0; i < pool.length; i++) {
    r -= weights[i];
    if (r <= 0) return pool[i];
  }
  return pool[pool.length - 1];
};

TL.rollWeight = function (rng, fish) {
  /* Lognormal-ish: most fish near the middle, a few real trophies. */
  var u = (rng() + rng() + rng()) / 3;
  var kg = fish.kg[0] + (fish.kg[1] - fish.kg[0]) * Math.pow(u, 1.35);
  return Math.round(kg * 10) / 10;
};

TL.fishValue = function (fish, kg, isNew) {
  var base = fish.rarity === 'legend' ? 60 : fish.rarity === 'rare' ? 16 : 6;
  return Math.round(base + kg * 2.5 + (isNew ? 10 : 0));
};

/* Fight maths shared by the live game and the headless balance sim.
   Tension 0..100; the green band is 35..80 (line level widens the top).
   Holding reel adds tension and closes distance; the fish's run phase
   adds its pull. Strain above the band snaps the line when it fills. */
TL.greenTop = function (lineLevel) { return 80 + lineLevel * 4; };

TL.fightStep = function (f, holding, dt, lineLevel) {
  f.tired = (f.tired || 0) + dt;
  var tire = Math.max(0.5, 1 - f.tired * 0.012); /* a long fight tires the fish */
  var pullNow = (f.phase === 'run' ? f.fish.pull : f.phase === 'jump' ? f.fish.pull * 1.25 : f.fish.pull * 0.25) * tire;
  if (holding) {
    f.tension += (52 + pullNow * 0.65) * dt;
    if (f.tension < 92) f.distance -= Math.max(1.5, 5.9 - f.fish.pull * 0.042) * dt;
  } else {
    f.tension -= 55 * dt;
    f.distance += (f.phase === 'run' ? 2.4 + f.fish.pull * 0.02 : f.phase === 'jump' ? 1.2 : 0.6) * tire * dt;
  }
  f.tension = Math.max(0, Math.min(100, f.tension));
  if (f.tension > TL.greenTop(lineLevel)) f.strain += dt / 0.55;
  else f.strain = Math.max(0, f.strain - dt / 1.2);
  if (f.tension < 12) f.slack += dt; else f.slack = 0;
  f.distance = Math.max(0, Math.min(46, f.distance));
  return f;
};

/* Balance sim: a competent bot casts, hooks on the mark, and reels with
   a simple tension policy. Used by the quality gate, not by players. */
TL.simulateCasts = function (casts, seed) {
  var rng = TL.makeRng(seed || 12345);
  var stats = { casts: casts, hooked: 0, landed: 0, snapped: 0, escaped: 0,
    biteTotal: 0, kg: 0, coins: 0, byRarity: { common: [0, 0], rare: [0, 0], legend: [0, 0] } };
  for (var c = 0; c < casts; c++) {
    var zone = c % 3;
    var bait = zone === 2 ? 2 : 1;
    var fish = TL.rollSpecies(rng, zone, bait);
    var kg = TL.rollWeight(rng, fish);
    stats.biteTotal += 1.5 + rng() * 3.5;
    if (rng() > 0.88) continue; /* bot hooks inside the window 88% */
    stats.hooked++;
    stats.byRarity[fish.rarity][1]++;
    var f = { fish: fish, tension: 45, distance: 22, strain: 0, slack: 0, phase: 'rest' };
    var phaseT = 0, t = 0, outcome = 'escaped';
    while (t < 40) {
      var dt = 1 / 30;
      phaseT -= dt; t += dt;
      if (phaseT <= 0) {
        var r = rng();
        f.phase = r < 0.42 ? 'run' : r < 0.52 ? 'jump' : 'rest';
        phaseT = 0.8 + rng() * 1.4;
      }
      var holding = f.tension < 68 && !(f.phase === 'jump' && f.tension > 50);
      TL.fightStep(f, holding, dt, 1);
      if (f.strain >= 1) { outcome = 'snapped'; break; }
      if (f.slack > 2.6) { outcome = 'escaped'; break; }
      if (f.distance <= 0.5) { outcome = 'landed'; break; }
    }
    if (outcome === 'landed') {
      stats.landed++; stats.kg += kg; stats.coins += TL.fishValue(fish, kg, false);
      stats.byRarity[fish.rarity][0]++;
    } else if (outcome === 'snapped') stats.snapped++;
    else stats.escaped++;
  }
  stats.avgBite = stats.biteTotal / casts;
  return stats;
};

window.TL = TL;
