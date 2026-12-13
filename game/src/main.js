'use strict';
/* Tide Ledger — game state and loop: aim and cast, wait for the bite,
   hook on the mark, fight on tension, count the catch, spend the coins,
   and finish when the market bell rings. Keyboard and mouse, one run
   of three dawn minutes, journal and records kept between mornings. */
var TL = window.TL || {};

var canvas = document.getElementById('game');
var ctx = canvas.getContext('2d');
var statusEl = document.getElementById('status');
var shopEl = document.getElementById('shop');

var params = new URLSearchParams(location.search);
var STAGE = params.get('stage') || '';
var rng = TL.makeRng(parseInt(params.get('seed') || '20261213', 10));

function loadSave() {
  var save = { journal: {}, records: {}, bestKg: 0 };
  try {
    var raw = localStorage.getItem('tide-ledger-save');
    if (raw) {
      var parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        if (parsed.journal && typeof parsed.journal === 'object') save.journal = parsed.journal;
        if (parsed.records && typeof parsed.records === 'object') save.records = parsed.records;
        if (typeof parsed.bestKg === 'number') save.bestKg = parsed.bestKg;
      }
    }
  } catch (e) { /* storage refused (sandboxed frame): play unsaved */ }
  return save;
}
function storeSave() {
  try {
    localStorage.setItem('tide-ledger-save', JSON.stringify({
      journal: g.journal, records: g.records, bestKg: g.bestKg
    }));
  } catch (e) { /* unsaved is fine */ }
}

var save = loadSave();
var g = {
  t: 0, phase: 'aim', paused: false,
  runLength: 180, timeLeft: 180,
  zone: 1, power: 0, charging: false, powerDir: 1, casts: 0,
  bobber: { x: 830, y: TL.WATER_Y }, castFlyT: 0, castFrom: null, castTo: null,
  waitT: 0, biteAt: 0, nibbleAt: 0, shadow: null, pendingFish: null,
  fight: null, holding: false,
  caught: 0, totalKg: 0, quotaFish: 7, quotaKg: 20,
  coins: 20, coinsEarned: 0, baitLevel: 0, lineLevel: 0, coffeeUsed: false,
  journal: save.journal, records: save.records, bestKg: save.bestKg,
  lastCatch: null, runCatch: [], message: '', messageT: 0, grade: 'C',
  reelClickT: 0
};

function say(text) {
  g.message = text; g.messageT = 3.2;
  if (statusEl) statusEl.textContent = text;
}

/* ---------- shop: bait, line, coffee — one click between casts ---------- */
var SHOP = [
  { key: '1', label: function () { return g.baitLevel >= 2 ? '1 · Bait MAX — rarest fish' : '1 · Bait Lv' + (g.baitLevel + 1) + ' — rarer fish · ' + (15 + g.baitLevel * 15) + 'c'; },
    cost: function () { return 15 + g.baitLevel * 15; },
    can: function () { return g.baitLevel < 2 && g.coins >= this.cost(); },
    buy: function () { g.coins -= this.cost(); g.baitLevel++; say('Better bait on the hook — rarer fish come looking'); } },
  { key: '2', label: function () { return g.lineLevel >= 2 ? '2 · Line MAX — widest green' : '2 · Line Lv' + (g.lineLevel + 1) + ' — wider green · ' + (15 + g.lineLevel * 15) + 'c'; },
    cost: function () { return 15 + g.lineLevel * 15; },
    can: function () { return g.lineLevel < 2 && g.coins >= this.cost(); },
    buy: function () { g.coins -= this.cost(); g.lineLevel++; say('Stronger line — the green band widens'); } },
  { key: '3', label: function () { return g.coffeeUsed ? '3 · Coffee — drunk' : '3 · Coffee — +20s dawn · 20c'; },
    cost: function () { return 20; },
    can: function () { return !g.coffeeUsed && g.coins >= 20; },
    buy: function () { g.coins -= 20; g.coffeeUsed = true; g.timeLeft += 20; say('Coffee. Twenty more seconds of dawn'); } }
];
var shopButtons = SHOP.map(function (item) {
  var b = document.createElement('button');
  b.type = 'button';
  b.addEventListener('click', function () {
    TL.Audio.unlock();
    if (item.can() && g.phase === 'aim') { item.buy(); TL.Audio.coin(); refreshShop(); }
    canvas.focus();
  });
  shopEl.appendChild(b);
  return b;
});
function refreshShop() {
  SHOP.forEach(function (item, i) {
    shopButtons[i].textContent = item.label();
    shopButtons[i].disabled = !(g.phase === 'aim' && item.can());
  });
  positionShop();
}
function positionShop() {
  var rect = canvas.getBoundingClientRect();
  var scale = rect.width / TL.W;
  shopEl.style.left = (rect.left + 24 * scale) + 'px';
  shopEl.style.top = (rect.top + 742 * scale) + 'px';
  shopEl.style.transform = 'scale(' + Math.max(0.6, scale) + ')';
  shopEl.style.transformOrigin = 'left top';
}

/* ---------- run flow ---------- */
function newRun() {
  g.phase = 'aim'; g.timeLeft = g.runLength; g.casts = 0;
  g.caught = 0; g.totalKg = 0; g.coins = 20; g.coinsEarned = 0;
  g.baitLevel = 0; g.lineLevel = 0; g.coffeeUsed = false;
  g.lastCatch = null; g.runCatch = []; g.fight = null; g.shadow = null;
  g.power = 0; g.charging = false; g.holding = false; g.paused = false;
  say('Dawn. Fill the quota before the bell');
  refreshShop();
}

function startCast() {
  var z = TL.ZONES[g.zone];
  /* power steers the landing spot inside the chosen water;
     the sweet spot lands mid-zone where fish gather */
  var frac = 0.12 + (g.power / 100) * 0.76;
  var splash = Math.abs(g.power - 62) > 34;
  g.castFrom = { x: 560, y: 250 };
  g.castTo = { x: z.x0 + (z.x1 - z.x0) * frac, y: TL.WATER_Y + 6 };
  g.bobber.x = g.castFrom.x; g.bobber.y = g.castFrom.y;
  g.castFlyT = 0; g.phase = 'castFly'; g.casts++;
  g.splashy = splash;
  TL.Audio.cast();
  refreshShop();
}

function landCast() {
  g.phase = 'wait';
  g.pendingFish = TL.rollSpecies(rng, g.zone, g.baitLevel);
  var first = g.casts === 1;
  g.biteAt = first ? 1.6 : 1.5 + rng() * 3.5 + (g.splashy ? 1.6 : 0);
  g.waitT = 0; g.nibbleAt = g.biteAt * 0.55;
  var fromLeft = rng() < 0.5;
  g.shadow = { fish: g.pendingFish, x: g.bobber.x + (fromLeft ? -260 : 260), y: TL.WATER_Y + 70 + rng() * 60 };
  TL.Audio.splash();
  if (g.splashy) say('Big splash — the fish keep their distance…');
}

function hookFish() {
  var fish = g.pendingFish;
  g.fight = {
    fish: fish, kg: TL.rollWeight(rng, fish),
    tension: 42, distance: 19 + g.zone * 4, strain: 0, slack: 0,
    phase: 'rest', phaseT: 1.1, jumpT: 0,
    fishX: g.bobber.x, fishY: TL.WATER_Y + 46
  };
  g.phase = 'fight'; g.holding = false; g.shadow = null;
  TL.Audio.hook();
  say(fish.name + ' on the line — hold the green!');
  refreshShop();
}

function landFish() {
  var f = g.fight;
  var isNew = !g.journal[f.fish.id];
  var isRecord = !g.records[f.fish.id] || f.kg > g.records[f.fish.id];
  g.journal[f.fish.id] = true;
  if (isRecord) g.records[f.fish.id] = f.kg;
  var coins = TL.fishValue(f.fish, f.kg, isNew);
  g.coins += coins; g.coinsEarned += coins;
  g.caught++; g.totalKg = Math.round((g.totalKg + f.kg) * 10) / 10;
  g.lastCatch = { fish: f.fish, kg: f.kg, coins: coins, isNew: isNew, isRecord: isRecord };
  g.runCatch.push(g.lastCatch);
  g.phase = 'catch'; g.catchT = 2.6; g.fight = null; g.holding = false;
  TL.Audio.setTension(0, false);
  TL.Audio.catchFish(f.fish.rarity !== 'common');
  say(f.fish.name + ' counted — ' + g.caught + '/' + g.quotaFish + ' fish');
  storeSave(); refreshShop();
}

function loseFish(why) {
  g.phase = 'aim'; g.fight = null; g.holding = false; g.power = 0;
  TL.Audio.setTension(0, false);
  if (why === 'snap') { TL.Audio.snap(); say('SNAP! The line gave — ease off in the red'); }
  else say('It slipped the hook — keep some tension on');
  refreshShop();
}

function endRun() {
  g.phase = 'result'; g.fight = null; g.holding = false;
  var qMet = g.caught >= g.quotaFish && g.totalKg >= g.quotaKg;
  var known = TL.SPECIES.filter(function (f) { return g.journal[f.id]; }).length;
  var score = g.totalKg + g.caught * 2 + known * 1.5;
  g.grade = qMet && score > 52 ? 'S' : qMet ? 'A' : score > 34 ? 'B' : score > 18 ? 'C' : 'D';
  if (g.totalKg > g.bestKg) g.bestKg = g.totalKg;
  TL.Audio.setTension(0, false);
  TL.Audio.bell();
  say('The market bell rings');
  storeSave(); refreshShop();
}

/* ---------- per-frame update ---------- */
function update(dt) {
  g.t += dt;
  if (g.messageT > 0) { g.messageT -= dt; if (g.messageT <= 0) g.message = ''; }
  if (g.phase !== 'result') {
    g.timeLeft -= dt;
    if (g.timeLeft <= 0) { g.timeLeft = 0; endRun(); return; }
  }
  if (g.phase === 'aim' && g.charging) {
    g.power += g.powerDir * 85 * dt;
    if (g.power >= 100) { g.power = 100; g.powerDir = -1; }
    if (g.power <= 0) { g.power = 0; g.powerDir = 1; }
  }
  if (g.phase === 'castFly') {
    g.castFlyT += dt / 0.75;
    var t = Math.min(1, g.castFlyT);
    g.bobber.x = g.castFrom.x + (g.castTo.x - g.castFrom.x) * t;
    g.bobber.y = g.castFrom.y + (g.castTo.y - g.castFrom.y) * t - Math.sin(t * Math.PI) * 150;
    if (t >= 1) landCast();
  }
  if (g.phase === 'wait') {
    g.waitT += dt;
    if (g.shadow) {
      var dx = g.bobber.x - g.shadow.x;
      g.shadow.x += dx * Math.min(1, dt * (0.5 + g.waitT / g.biteAt));
      g.shadow.y += ((TL.WATER_Y + 40) - g.shadow.y) * dt * 0.8;
    }
    if (g.waitT >= g.nibbleAt && g.nibbleAt > 0) { g.nibbleAt = 0; TL.Audio.nibble(); }
    if (g.waitT >= g.biteAt) {
      g.phase = 'bite'; g.biteT = g.casts === 1 ? 1.1 : 0.8;
      TL.Audio.bite();
    }
  }
  if (g.phase === 'bite') {
    g.biteT -= dt;
    if (g.biteT <= 0) {
      g.phase = 'aim'; g.shadow = null; g.power = 0;
      say('Too slow — it took the bait and left');
      refreshShop();
    }
  }
  if (g.phase === 'fight' && g.fight) {
    var f = g.fight;
    f.phaseT -= dt;
    if (f.phaseT <= 0) {
      var r = rng();
      f.phase = r < 0.4 ? 'run' : r < 0.52 ? 'jump' : 'rest';
      f.phaseT = f.phase === 'jump' ? 0.85 : 0.9 + rng() * 1.3;
      f.jumpT = 0;
      if (f.phase === 'jump') { TL.Audio.jump(); say('It jumps — RELEASE, then reel!'); }
      if (f.phase === 'run') say('It runs — let it tire, then reel');
    }
    if (f.phase === 'jump') f.jumpT = Math.min(1, (f.jumpT || 0) + dt / 0.85);
    TL.fightStep(f, g.holding, dt, g.lineLevel);
    /* fish position follows distance: far right when far, dock when close */
    var frac2 = f.distance / 34;
    f.fishX = 470 + frac2 * 620 + Math.sin(g.t * 2.2) * 14;
    var baseY = TL.WATER_Y + 30 + TL.ZONES[f.fish.zone].depth * 90;
    f.fishY = f.phase === 'jump'
      ? TL.WATER_Y - Math.sin((f.jumpT || 0) * Math.PI) * 120 + 6
      : baseY + Math.sin(g.t * 3.1) * 12;
    TL.Audio.setTension(f.tension, true);
    if (g.holding) {
      g.reelClickT -= dt;
      if (g.reelClickT <= 0) { g.reelClickT = 0.14; TL.Audio.reelClick(); }
    }
    if (f.strain >= 1) loseFish('snap');
    else if (f.slack > 2.6) loseFish('slack');
    else if (f.distance <= 0.5) landFish();
  }
  if (g.phase === 'catch') {
    g.catchT -= dt;
    if (g.catchT <= 0) { g.phase = 'aim'; g.power = 0; refreshShop(); }
  }
}

/* ---------- input: one press verb, read by phase ---------- */
function pressDown() {
  TL.Audio.unlock();
  if (g.paused) { g.paused = false; say(''); return; }
  if (g.phase === 'aim') { g.charging = true; g.power = 0; g.powerDir = 1; }
  else if (g.phase === 'wait') {
    g.phase = 'aim'; g.shadow = null; g.power = 0;
    say('Too early — you scared it off. Wait for the !');
    refreshShop();
  }
  else if (g.phase === 'bite') hookFish();
  else if (g.phase === 'fight') g.holding = true;
  else if (g.phase === 'catch') { g.phase = 'aim'; g.power = 0; refreshShop(); }
  else if (g.phase === 'result') newRun();
}
function pressUp() {
  if (g.phase === 'aim' && g.charging) { g.charging = false; startCast(); }
  if (g.phase === 'fight') g.holding = false;
}

document.addEventListener('keydown', function (e) {
  if (e.repeat) return;
  var k = e.key;
  if (k === ' ' || k === 'Spacebar') { e.preventDefault(); pressDown(); }
  else if (k === 'ArrowLeft' && g.phase === 'aim') { g.zone = Math.max(0, g.zone - 1); say(TL.ZONES[g.zone].name + ' water'); }
  else if (k === 'ArrowRight' && g.phase === 'aim') { g.zone = Math.min(2, g.zone + 1); say(TL.ZONES[g.zone].name + ' water'); }
  else if ((k === 'p' || k === 'P')) { g.paused = !g.paused; say(g.paused ? 'Paused — P to resume' : ''); }
  else if ((k === 'm' || k === 'M')) say(TL.Audio.toggleMute() ? 'Muted' : 'Sound on');
  else if ((k === 'r' || k === 'R') && g.phase === 'result') newRun();
  else if (k >= '1' && k <= '3' && g.phase === 'aim') {
    var item = SHOP[Number(k) - 1];
    if (item.can()) { item.buy(); TL.Audio.coin(); refreshShop(); }
    else say('Not enough coins, or already maxed');
  }
});
document.addEventListener('keyup', function (e) {
  if (e.key === ' ' || e.key === 'Spacebar') { e.preventDefault(); pressUp(); }
});
canvas.addEventListener('pointerdown', function (e) { canvas.focus(); pressDown(); });
document.addEventListener('pointerup', function () { pressUp(); });
document.addEventListener('visibilitychange', function () {
  if (document.hidden && g.phase !== 'result') g.paused = true;
});

/* ---------- fit the 1280x800 stage into the window ---------- */
function fit() {
  var scale = Math.min(window.innerWidth / TL.W, window.innerHeight / TL.H);
  canvas.style.width = Math.floor(TL.W * scale) + 'px';
  canvas.style.height = Math.floor(TL.H * scale) + 'px';
  positionShop();
}
window.addEventListener('resize', fit);

/* ---------- deterministic staging for screenshots ---------- */
function stage(name) {
  g.journal = { minnow: 1, perch: 1, runner: 1, bream: 1, hake: 1 };
  g.records = { grouper: 5.2 };
  g.bestKg = 24.6;
  if (name === 'cover') {
    g.phase = 'fight'; g.zone = 1; g.casts = 6;
    g.timeLeft = 107; g.caught = 6; g.totalKg = 17.4; g.coins = 64;
    g.baitLevel = 2; g.lineLevel = 1;
    var grouper = TL.SPECIES[7];
    g.lastCatch = { fish: TL.SPECIES[5], kg: 3.1, coins: 21, isNew: false };
    g.fight = { fish: grouper, kg: 5.6, tension: 63, distance: 13, strain: 0, slack: 0,
      phase: 'jump', phaseT: 0.5, jumpT: 0.45, fishX: 845, fishY: TL.WATER_Y - 92 };
    g.holding = true;
    say('Stone Grouper on the line — hold the green!');
  } else if (name === 'cast') {
    g.phase = 'aim'; g.zone = 1; g.casts = 0; g.power = 58; g.charging = true; g.journal = {};
    g.timeLeft = 172; g.coins = 20;
    g.shadow = null;
    say('REEF water — coral runner, lantern bream, ribbon eel…');
  } else if (name === 'catch') {
    g.phase = 'catch'; g.zone = 1; g.casts = 5;
    g.timeLeft = 96; g.caught = 5; g.totalKg = 14.3; g.coins = 71;
    g.baitLevel = 1; g.lineLevel = 1;
    g.journal.eel = 1;
    g.lastCatch = { fish: TL.SPECIES[6], kg: 2.4, coins: 32, isNew: true, isRecord: true };
    say('Ribbon Eel counted — 5/7 fish');
  } else if (name === 'result') {
    g.phase = 'result'; g.timeLeft = 0; g.casts = 11;
    g.caught = 8; g.totalKg = 23.8; g.coins = 96; g.coinsEarned = 148;
    g.journal.eel = 1; g.journal.grouper = 1; g.journal.ray = 1;
    g.grade = 'A';
    g.runCatch = [
      { fish: TL.SPECIES[1], kg: 1.2 }, { fish: TL.SPECIES[4], kg: 2.6 },
      { fish: TL.SPECIES[5], kg: 3.1 }, { fish: TL.SPECIES[6], kg: 2.4 },
      { fish: TL.SPECIES[7], kg: 5.6 }, { fish: TL.SPECIES[8], kg: 4.2 },
      { fish: TL.SPECIES[9], kg: 4.7 }
    ];
    g.message = '';
  }
  refreshShop();
}

/* ---------- main loop ---------- */
var last = performance.now();
function frame(now) {
  var dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!g.paused && !STAGE) update(dt);
  else if (STAGE) g.t += 0.016;
  TL.drawScene(ctx, g);
  var rod = TL.drawDockAndKeeper(ctx, g);
  TL.drawLineAndFish(ctx, g, rod);
  TL.drawHud(ctx, g);
  TL.drawTitle(ctx, g);
  TL.drawPowerMeter(ctx, g);
  TL.drawTensionMeter(ctx, g);
  TL.drawCatchCard(ctx, g);
  TL.drawResult(ctx, g);
  if (g.paused && !STAGE) {
    ctx.fillStyle = 'rgba(10,28,42,0.55)'; ctx.fillRect(0, 0, TL.W, TL.H);
    ctx.fillStyle = '#fff3d6'; ctx.font = 'bold 44px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('PAUSED — P to resume', TL.W / 2, TL.H / 2);
  }
  requestAnimationFrame(frame);
}

fit();
if (STAGE) stage(STAGE); else { say('Dawn. Fill the quota before the bell'); refreshShop(); }
canvas.focus();
requestAnimationFrame(frame);

/* Hooks for the headless playtest and balance gate (not used in play). */
window.__TL = {
  game: g, pressDown: pressDown, pressUp: pressUp, update: update,
  newRun: newRun, simulateCasts: TL.simulateCasts, stage: stage
};
window.TL = TL;
