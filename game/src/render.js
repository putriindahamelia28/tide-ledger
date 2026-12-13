'use strict';
/* Tide Ledger — all drawing: dawn sky, layered water, dock and keeper,
   bent rod, catenary line, species silhouettes, HUD, journal, shop labels,
   catch card and the market-bell panel. Canvas 2D, no image assets. */
var TL = window.TL || {};
TL.W = 1280; TL.H = 800; TL.WATER_Y = 430;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
TL.rr = rr;

TL.drawFishShape = function (ctx, fish, x, y, len, angle, flip, alpha) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(angle || 0);
  if (flip) ctx.scale(-1, 1);
  ctx.globalAlpha = alpha == null ? 1 : alpha;
  var h = len * 0.34 * fish.shape;
  /* tail */
  ctx.fillStyle = fish.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.lineTo(-len * 0.72, -h * 0.85);
  ctx.lineTo(-len * 0.66, 0);
  ctx.lineTo(-len * 0.72, h * 0.85);
  ctx.closePath(); ctx.fill();
  /* body */
  var grad = ctx.createLinearGradient(0, -h, 0, h);
  grad.addColorStop(0, fish.body); grad.addColorStop(1, fish.fin);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-len * 0.48, 0);
  ctx.quadraticCurveTo(-len * 0.1, -h, len * 0.34, -h * 0.45);
  ctx.quadraticCurveTo(len * 0.55, 0, len * 0.34, h * 0.45);
  ctx.quadraticCurveTo(-len * 0.1, h, -len * 0.48, 0);
  ctx.fill();
  /* pattern */
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(20,40,55,0.35)';
  if (fish.pattern === 'stripes') {
    for (var i = 0; i < 4; i++) ctx.fillRect(-len * 0.3 + i * len * 0.17, -h, len * 0.07, h * 2);
  } else if (fish.pattern === 'spots') {
    var spots = [[-0.25, -0.3], [-0.05, 0.25], [0.12, -0.35], [0.28, 0.15], [-0.35, 0.3]];
    for (var j = 0; j < spots.length; j++) {
      ctx.beginPath();
      ctx.arc(spots[j][0] * len, spots[j][1] * h, len * 0.055, 0, 6.29);
      ctx.fill();
    }
  }
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(-len * 0.5, h * 0.35, len, h * 0.4);
  ctx.restore();
  /* dorsal fin + eye + gill */
  ctx.fillStyle = fish.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.12, -h * 0.72);
  ctx.quadraticCurveTo(len * 0.05, -h * 1.35, len * 0.2, -h * 0.6);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(20,40,55,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(len * 0.22, 0, h * 0.55, -1.1, 1.1); ctx.stroke();
  ctx.fillStyle = '#10222e';
  ctx.beginPath(); ctx.arc(len * 0.38, -h * 0.18, Math.max(2.5, len * 0.035), 0, 6.29); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(len * 0.39, -h * 0.24, Math.max(1, len * 0.014), 0, 6.29); ctx.fill();
  ctx.restore();
};

TL.drawScene = function (ctx, g) {
  var W = TL.W, H = TL.H, WY = TL.WATER_Y;
  var day = 1 - Math.max(0, g.timeLeft) / g.runLength; /* 0 dawn -> 1 morning */
  /* sky */
  var sky = ctx.createLinearGradient(0, 0, 0, WY);
  sky.addColorStop(0, day < 0.5 ? '#2c4a72' : '#4a7aa8');
  sky.addColorStop(0.55, '#c97b5a');
  sky.addColorStop(1, '#f6c177');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, WY);
  /* sun climbing */
  var sunX = 980, sunY = 400 - day * 210;
  var glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
  glow.addColorStop(0, 'rgba(255,230,160,0.95)');
  glow.addColorStop(0.25, 'rgba(255,200,110,0.55)');
  glow.addColorStop(1, 'rgba(255,200,110,0)');
  ctx.fillStyle = glow; ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.arc(sunX, sunY, 42, 0, 6.29); ctx.fill();
  /* clouds */
  ctx.fillStyle = 'rgba(255,220,200,0.5)';
  [[210, 110, 150], [560, 80, 110], [1120, 140, 130]].forEach(function (c, i) {
    var cx = c[0] + Math.sin(g.t * 0.05 + i) * 8;
    ctx.beginPath();
    ctx.ellipse(cx, c[1], c[2], 20, 0, 0, 6.29);
    ctx.ellipse(cx + 50, c[1] + 12, c[2] * 0.7, 15, 0, 0, 6.29);
    ctx.fill();
  });
  /* far hills + lighthouse */
  ctx.fillStyle = '#3d5a6e';
  ctx.beginPath();
  ctx.moveTo(0, WY); ctx.lineTo(0, 350); ctx.lineTo(300, 300); ctx.lineTo(620, 360);
  ctx.lineTo(900, 320); ctx.lineTo(W, 370); ctx.lineTo(W, WY); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2c4356';
  ctx.beginPath();
  ctx.moveTo(0, WY); ctx.lineTo(0, 395); ctx.lineTo(420, 375); ctx.lineTo(820, 405);
  ctx.lineTo(W, 390); ctx.lineTo(W, WY); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8e0d0'; ctx.fillRect(1176, 268, 26, 118);
  ctx.fillStyle = '#c0503c'; ctx.fillRect(1176, 292, 26, 20); ctx.fillRect(1176, 332, 26, 20);
  ctx.fillStyle = '#22384a'; ctx.fillRect(1172, 252, 34, 18);
  ctx.fillStyle = 'rgba(255,240,180,' + (0.55 - day * 0.35) + ')';
  ctx.beginPath(); ctx.moveTo(1189, 261); ctx.lineTo(1010, 300); ctx.lineTo(1010, 345); ctx.closePath(); ctx.fill();
  /* water */
  var wat = ctx.createLinearGradient(0, WY, 0, H);
  wat.addColorStop(0, '#3f7d96'); wat.addColorStop(0.35, '#2a5d78'); wat.addColorStop(1, '#12384e');
  ctx.fillStyle = wat; ctx.fillRect(0, WY, W, H - WY);
  /* sun path on water */
  ctx.fillStyle = 'rgba(255,205,120,0.16)';
  for (var i = 0; i < 26; i++) {
    var yy = WY + 8 + i * 13;
    var ww = 22 + i * 4.5 + Math.sin(g.t * 2 + i * 1.7) * 12;
    ctx.fillRect(sunX - ww / 2, yy, ww, 4);
  }
  /* zone bands + labels */
  TL.ZONES.forEach(function (z, zi) {
    ctx.fillStyle = zi === g.zone ? 'rgba(255,225,150,0.13)' : 'rgba(255,255,255,0.03)';
    ctx.fillRect(z.x0, WY, z.x1 - z.x0, H - WY);
    if (zi === g.zone) {
      ctx.strokeStyle = 'rgba(255,225,150,0.65)'; ctx.lineWidth = 2;
      ctx.setLineDash([8, 7]);
      ctx.strokeRect(z.x0 + 3, WY + 3, z.x1 - z.x0 - 6, H - WY - 6);
      ctx.setLineDash([]);
    }
    ctx.fillStyle = zi === g.zone ? '#ffe9a8' : 'rgba(220,240,250,0.55)';
    ctx.font = 'bold 19px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(z.name, (z.x0 + z.x1) / 2, WY + 30);
    ctx.font = '12.5px Georgia, serif';
    ctx.fillStyle = 'rgba(220,240,250,0.65)';
    var names = TL.SPECIES.filter(function (f) { return f.zone === zi; })
      .map(function (f) { return g.journal[f.id] ? f.name : '? ? ?'; }).join(' · ');
    ctx.fillText(names, (z.x0 + z.x1) / 2, WY + 54);
  });
  /* reef rocks + weed silhouettes */
  ctx.fillStyle = 'rgba(16,44,60,0.8)';
  [[760, 700, 90], [880, 735, 120], [520, 745, 80]].forEach(function (r) {
    ctx.beginPath(); ctx.ellipse(r[0], r[1], r[2], 34, 0, 3.14, 6.29); ctx.fill();
  });
  ctx.strokeStyle = 'rgba(30,90,70,0.75)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (var k = 0; k < 14; k++) {
    var wx = 470 + k * 56, sway = Math.sin(g.t * 1.3 + k) * 9;
    ctx.beginPath(); ctx.moveTo(wx, H);
    ctx.quadraticCurveTo(wx + sway, H - 55, wx + sway * 1.6, H - 95 - (k % 3) * 22);
    ctx.stroke();
  }
  /* surface sparkle */
  ctx.strokeStyle = 'rgba(255,240,210,0.5)'; ctx.lineWidth = 2;
  for (var s = 0; s < 30; s++) {
    var sx = (s * 173 + Math.sin(g.t + s) * 20) % W;
    var sy = WY + 68 + (s * 37) % 90;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + 22 + (s % 4) * 7, sy); ctx.stroke();
  }
};

TL.drawDockAndKeeper = function (ctx, g) {
  var WY = TL.WATER_Y;
  /* posts + planks */
  ctx.fillStyle = '#4a3220';
  [60, 170, 280, 380].forEach(function (x) { ctx.fillRect(x, WY - 6, 20, 150); });
  ctx.fillStyle = '#6e4a2c';
  ctx.fillRect(0, WY - 26, 430, 24);
  ctx.strokeStyle = 'rgba(40,24,12,0.6)'; ctx.lineWidth = 2;
  for (var i = 0; i < 9; i++) {
    ctx.beginPath(); ctx.moveTo(i * 50, WY - 26); ctx.lineTo(i * 50, WY - 2); ctx.stroke();
  }
  ctx.fillStyle = '#7d5734'; ctx.fillRect(0, WY - 26, 430, 6);
  /* crate, bucket, lantern, journal book on the dock */
  ctx.fillStyle = '#8a6238'; ctx.fillRect(52, WY - 86, 74, 60);
  ctx.strokeStyle = '#5a3d20'; ctx.lineWidth = 3; ctx.strokeRect(52, WY - 86, 74, 60);
  ctx.beginPath(); ctx.moveTo(52, WY - 86); ctx.lineTo(126, WY - 26);
  ctx.moveTo(126, WY - 86); ctx.lineTo(52, WY - 26); ctx.stroke();
  ctx.fillStyle = '#9ab6c2';
  ctx.beginPath(); ctx.moveTo(150, WY - 62); ctx.lineTo(196, WY - 62);
  ctx.lineTo(188, WY - 26); ctx.lineTo(158, WY - 26); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#3f7d96'; ctx.fillRect(153, WY - 62, 40, 7);
  if (g.lastCatch) TL.drawFishShape(ctx, g.lastCatch.fish, 173, WY - 66, 62, -0.25, false, 1);
  ctx.fillStyle = '#22384a'; ctx.fillRect(28, WY - 150, 8, 124);
  var lampGlow = ctx.createRadialGradient(32, WY - 162, 4, 32, WY - 162, 70);
  lampGlow.addColorStop(0, 'rgba(255,215,130,0.9)'); lampGlow.addColorStop(1, 'rgba(255,215,130,0)');
  ctx.fillStyle = lampGlow; ctx.fillRect(-40, WY - 235, 150, 150);
  ctx.fillStyle = '#ffd98a'; rr(ctx, 20, WY - 178, 24, 30, 5); ctx.fill();
  ctx.strokeStyle = '#22384a'; ctx.lineWidth = 3; rr(ctx, 20, WY - 178, 24, 30, 5); ctx.stroke();
  /* keeper silhouette */
  var kx = 300, ky = WY - 26;
  var lean = g.phase === 'fight' ? g.fight.tension * 0.06 : 4;
  ctx.strokeStyle = '#1d2f3f'; ctx.lineCap = 'round';
  ctx.lineWidth = 15;
  ctx.beginPath(); ctx.moveTo(kx, ky); ctx.lineTo(kx - 6, ky - 62); ctx.stroke(); /* legs */
  ctx.beginPath(); ctx.moveTo(kx + 4, ky); ctx.lineTo(kx + 16, ky - 58); ctx.stroke();
  ctx.lineWidth = 21;
  ctx.beginPath(); ctx.moveTo(kx + 2, ky - 58); ctx.lineTo(kx + 10 - lean * 0.4, ky - 118); ctx.stroke(); /* coat */
  ctx.fillStyle = '#e8b88a';
  ctx.beginPath(); ctx.arc(kx + 13 - lean * 0.4, ky - 136, 16, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#b7791f'; /* sou'wester hat */
  ctx.beginPath(); ctx.ellipse(kx + 13 - lean * 0.4, ky - 148, 30, 8, -0.08, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.ellipse(kx + 13 - lean * 0.4, ky - 156, 17, 12, 0, 3.14, 6.29); ctx.fill();
  ctx.fillStyle = '#c0503c'; /* scarf */
  ctx.fillRect(kx - 2 - lean * 0.4, ky - 126, 30, 10);
  /* arms to rod handle */
  var hx = kx + 52, hy = ky - 104;
  ctx.strokeStyle = '#1d2f3f'; ctx.lineWidth = 12;
  ctx.beginPath(); ctx.moveTo(kx + 10 - lean * 0.4, ky - 112); ctx.lineTo(hx, hy); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(kx + 8 - lean * 0.4, ky - 100); ctx.lineTo(hx - 16, hy + 14); ctx.stroke();
  /* rod: bends with tension / cast power */
  var bend = g.phase === 'fight' ? g.fight.tension * 1.5
    : g.phase === 'aim' && g.charging ? g.power * 0.7 : 14;
  var tipX = hx + 215 - bend * 0.55, tipY = hy - 150 + bend * 0.75;
  ctx.strokeStyle = '#3a2a18'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(hx - 26, hy + 20);
  ctx.quadraticCurveTo(hx + 120, hy - 105, tipX, tipY); ctx.stroke();
  ctx.strokeStyle = '#8a6238'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(hx - 26, hy + 20);
  ctx.quadraticCurveTo(hx + 120, hy - 105, tipX, tipY); ctx.stroke();
  ctx.fillStyle = '#c8a24a';
  ctx.beginPath(); ctx.arc(hx - 4, hy + 16, 11, 0, 6.29); ctx.fill(); /* reel */
  ctx.fillStyle = '#22384a';
  ctx.beginPath(); ctx.arc(hx - 4, hy + 16, 5, 0, 6.29); ctx.fill();
  return { tipX: tipX, tipY: tipY, handX: hx, handY: hy };
};

TL.drawLineAndFish = function (ctx, g, rod) {
  var WY = TL.WATER_Y;
  var target = null;
  if (g.phase === 'castFly') target = { x: g.bobber.x, y: g.bobber.y };
  else if (g.phase === 'wait' || g.phase === 'bite') target = { x: g.bobber.x, y: WY + 4 + Math.sin(g.t * 3) * 3 + (g.phase === 'bite' ? 10 : 0) };
  else if (g.phase === 'fight') target = { x: g.fight.fishX, y: g.fight.fishY };
  else if (g.phase === 'catch') target = { x: 470, y: WY - 90 };
  if (target) {
    var sag = g.phase === 'fight' ? Math.max(6, 60 - g.fight.tension * 0.6) : 55;
    ctx.strokeStyle = g.phase === 'fight' && g.fight.tension > TL.greenTop(g.lineLevel)
      ? 'rgba(255,120,90,0.95)' : 'rgba(245,250,255,0.9)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(rod.tipX, rod.tipY);
    ctx.quadraticCurveTo((rod.tipX + target.x) / 2, Math.max(rod.tipY, target.y) + sag, target.x, target.y);
    ctx.stroke();
  }
  /* shadow fish approaching the bobber */
  if ((g.phase === 'wait' || g.phase === 'bite') && g.shadow) {
    TL.drawFishShape(ctx, g.shadow.fish, g.shadow.x, g.shadow.y,
      60 + g.shadow.fish.shape * 55, 0, g.shadow.x > g.bobber.x, 0.4);
  }
  /* bobber + ripples + the mark */
  if (g.phase === 'wait' || g.phase === 'bite' || g.phase === 'castFly') {
    var bx = g.bobber.x, by = g.phase === 'castFly' ? g.bobber.y : WY + 4 + Math.sin(g.t * 3) * 3 + (g.phase === 'bite' ? 10 : 0);
    if (g.phase !== 'castFly') {
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2;
      for (var i = 0; i < 3; i++) {
        var rad = 16 + ((g.t * 26 + i * 22) % 66);
        ctx.globalAlpha = 0.6 - rad / 130;
        ctx.beginPath(); ctx.ellipse(bx, WY + 8, rad, rad * 0.28, 0, 0, 6.29); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = '#e8e0d0';
    ctx.beginPath(); ctx.arc(bx, by, 10, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#c0392b';
    ctx.beginPath(); ctx.arc(bx, by, 10, 3.14, 6.29); ctx.fill();
    ctx.fillRect(bx - 2, by - 24, 4, 16);
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(bx, by - 26, 5, 0, 6.29); ctx.fill();
    if (g.phase === 'bite') {
      var pulse = 1 + Math.sin(g.t * 18) * 0.12;
      ctx.save(); ctx.translate(bx, by - 78); ctx.scale(pulse, pulse);
      ctx.fillStyle = '#ffd166'; ctx.strokeStyle = '#7a4a00'; ctx.lineWidth = 3;
      ctx.font = 'bold 64px Georgia, serif'; ctx.textAlign = 'center';
      ctx.strokeText('!', 0, 0); ctx.fillText('!', 0, 0);
      ctx.restore();
      ctx.fillStyle = '#fff3d6'; ctx.font = 'bold 21px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText('HOOK!  Space / click', bx, by - 108);
    }
  }
  /* the fighting fish, leaping or straining under the surface */
  if (g.phase === 'fight') {
    var f = g.fight;
    var len = 95 + f.fish.shape * 85;
    var ang = f.phase === 'jump' ? -0.5 + (f.jumpT || 0) * 0.9 : Math.sin(g.t * 6) * 0.12;
    TL.drawFishShape(ctx, f.fish, f.fishX, f.fishY, len, ang, false, f.fishY > WY + 26 ? 0.82 : 1);
    if (f.phase === 'jump' || f.fishY < WY + 20) {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      for (var d = 0; d < 22; d++) {
        var dx = f.fishX + Math.sin(d * 2.4 + g.t * 9) * (30 + (d % 5) * 14);
        var dy = WY + 4 - Math.abs(Math.cos(d * 1.9)) * (16 + (d % 4) * 13);
        ctx.beginPath(); ctx.arc(dx, dy, 2.6, 0, 6.29); ctx.fill();
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(f.fishX, WY + 8, 86, 17, 0, 0, 6.29); ctx.stroke();
    }
    ctx.fillStyle = '#fff3d6'; ctx.font = 'bold 20px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(f.fish.name + '  ·  ' + f.distance.toFixed(0) + ' m', f.fishX, Math.min(f.fishY, WY) - 78);
  }
  if (g.phase === 'catch' && g.lastCatch) {
    TL.drawFishShape(ctx, g.lastCatch.fish, 470, WY - 95, 150, -0.35, false, 1);
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (var d2 = 0; d2 < 14; d2++) {
      ctx.beginPath();
      ctx.arc(470 + Math.sin(d2 * 2.1) * 60, WY - 30 - (d2 % 4) * 16, 2.6, 0, 6.29); ctx.fill();
    }
  }
};

TL.drawHud = function (ctx, g) {
  var W = TL.W;
  ctx.fillStyle = 'rgba(16,38,54,0.88)';
  rr(ctx, 14, 12, W - 28, 74, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,138,0.7)'; ctx.lineWidth = 2; rr(ctx, 14, 12, W - 28, 74, 14); ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 27px Georgia, serif';
  ctx.fillText('TIDE LEDGER', 34, 46);
  ctx.fillStyle = '#cfe6f2'; ctx.font = '15px Georgia, serif';
  ctx.fillText('cast the reef · hold the green · fill the journal', 34, 70);
  /* market bell timer */
  var mm = Math.floor(Math.max(0, g.timeLeft) / 60), ss = Math.floor(Math.max(0, g.timeLeft) % 60);
  ctx.fillStyle = g.timeLeft < 30 ? '#ff9a7a' : '#fff3d6';
  ctx.font = 'bold 34px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('🔔 ' + mm + ':' + (ss < 10 ? '0' : '') + ss, 560, 50);
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; rr(ctx, 450, 60, 220, 12, 6); ctx.fill();
  ctx.fillStyle = g.timeLeft < 30 ? '#e86a4a' : '#ffd166';
  rr(ctx, 450, 60, 220 * Math.max(0, g.timeLeft) / g.runLength, 12, 6); ctx.fill();
  /* quota */
  var qMet = g.caught >= g.quotaFish && g.totalKg >= g.quotaKg;
  ctx.fillStyle = qMet ? '#9fe8a8' : '#fff3d6';
  ctx.font = 'bold 25px Georgia, serif';
  ctx.fillText('QUOTA  ' + g.caught + '/' + g.quotaFish + ' fish · ' + g.totalKg.toFixed(1) + '/' + g.quotaKg + ' kg' + (qMet ? '  ✓' : ''), 880, 46);
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; rr(ctx, 730, 58, 300, 12, 6); ctx.fill();
  ctx.fillStyle = '#7fd08a';
  rr(ctx, 730, 58, 300 * Math.min(1, (g.caught / g.quotaFish + g.totalKg / g.quotaKg) / 2), 12, 6); ctx.fill();
  /* coins + gear */
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd166'; ctx.font = 'bold 27px Georgia, serif';
  ctx.fillText('● ' + g.coins + ' coins', W - 34, 46);
  ctx.fillStyle = '#cfe6f2'; ctx.font = '16px Georgia, serif';
  ctx.fillText('bait Lv' + g.baitLevel + ' · line Lv' + g.lineLevel + (g.coffeeUsed ? ' · coffee drunk' : ''), W - 34, 70);
  /* journal strip, right side */
  var jx = W - 208, jy = 100;
  ctx.fillStyle = 'rgba(16,38,54,0.82)'; rr(ctx, jx, jy, 194, 196, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,138,0.55)'; rr(ctx, jx, jy, 194, 196, 12); ctx.stroke();
  var known = TL.SPECIES.filter(function (f) { return g.journal[f.id]; }).length;
  ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 18px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('JOURNAL  ' + known + '/12', jx + 97, jy + 27);
  TL.SPECIES.forEach(function (f, i) {
    var cx = jx + 40 + (i % 3) * 52, cy = jy + 62 + Math.floor(i / 3) * 40;
    if (g.journal[f.id]) TL.drawFishShape(ctx, f, cx, cy, 42, 0, false, 1);
    else {
      ctx.fillStyle = 'rgba(200,225,240,0.35)';
      ctx.font = 'bold 24px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText('?', cx, cy + 8);
    }
  });
  /* message line */
  if (g.message) {
    ctx.font = 'bold 24px Georgia, serif'; ctx.textAlign = 'center';
    var w = ctx.measureText(g.message).width + 44;
    ctx.fillStyle = 'rgba(16,38,54,0.85)'; rr(ctx, W / 2 - w / 2, 98, w, 42, 12); ctx.fill();
    ctx.fillStyle = '#fff3d6'; ctx.fillText(g.message, W / 2, 127);
  }
};

TL.drawTensionMeter = function (ctx, g) {
  if (g.phase !== 'fight') return;
  var x = 390, y = 712, w = 500, h = 34;
  var top = TL.greenTop(g.lineLevel);
  ctx.fillStyle = 'rgba(16,38,54,0.9)'; rr(ctx, x - 16, y - 44, w + 32, 104, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,138,0.7)'; ctx.lineWidth = 2; rr(ctx, x - 16, y - 44, w + 32, 104, 14); ctx.stroke();
  ctx.fillStyle = '#fff3d6'; ctx.font = 'bold 19px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(g.holding ? 'REELING — ease off before the red!' : 'HOLD Space / click to reel · release when it runs', x + w / 2, y - 24);
  /* bands: slack grey, green AMAN, red PUTUS — labelled, not colour alone */
  ctx.fillStyle = '#5a7080'; rr(ctx, x, y, w * 0.35, h, 8); ctx.fill();
  ctx.fillStyle = '#3fae5a'; ctx.fillRect(x + w * 0.35, y, w * (top - 35) / 100, h);
  ctx.fillStyle = '#d84a35'; rr(ctx, x + w * top / 100, y, w * (100 - top) / 100, h, 8); ctx.fill();
  ctx.fillStyle = '#0e2a1a'; ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText('AMAN ✓', x + w * (35 + top) / 200, y + 23);
  ctx.fillStyle = '#fff';
  ctx.fillText('PUTUS!', x + w * (top + 100) / 200, y + 23);
  ctx.fillStyle = '#e8f2f8'; ctx.fillText('SLACK', x + w * 0.17, y + 23);
  /* needle + strain cracks */
  var nx = x + w * g.fight.tension / 100;
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#10222e'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(nx, y - 8); ctx.lineTo(nx - 9, y - 22); ctx.lineTo(nx + 9, y - 22);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillRect(nx - 2, y, 4, h);
  if (g.fight.strain > 0.05) {
    ctx.fillStyle = 'rgba(216,74,53,0.9)';
    rr(ctx, x, y + h + 8, w * Math.min(1, g.fight.strain), 9, 4); ctx.fill();
    ctx.fillStyle = '#ffb09a'; ctx.font = 'bold 15px Georgia, serif';
    ctx.fillText('LINE STRAINING!', x + w / 2, y + h + 38);
  }
};

TL.drawPowerMeter = function (ctx, g) {
  if (g.phase !== 'aim') return;
  var x = 470, y = 668, w = 340, h = 30;
  ctx.fillStyle = 'rgba(16,38,54,0.9)'; rr(ctx, x - 16, y - 46, w + 32, 102, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,138,0.7)'; ctx.lineWidth = 2; rr(ctx, x - 16, y - 46, w + 32, 102, 14); ctx.stroke();
  ctx.fillStyle = '#fff3d6'; ctx.font = 'bold 20px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(g.charging ? 'Release to cast into the ' + TL.ZONES[g.zone].name + '!' : 'Hold Space / click — power — release to cast', x + w / 2, y - 16);
  ctx.fillStyle = 'rgba(255,255,255,0.15)'; rr(ctx, x, y, w, h, 8); ctx.fill();
  var grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#7fd08a'); grad.addColorStop(0.7, '#ffd166'); grad.addColorStop(1, '#e86a4a');
  ctx.fillStyle = grad;
  if (g.power > 0) rr(ctx, x, y, w * g.power / 100, h, 8), ctx.fill();
  /* sweet-spot notch */
  ctx.fillStyle = '#fff'; ctx.fillRect(x + w * 0.62, y - 5, 4, h + 10);
  ctx.font = '14px Georgia, serif'; ctx.fillText('sweet spot', x + w * 0.62, y + h + 22);
  ctx.fillStyle = '#cfe6f2';
  ctx.fillText('← → choose water · 1/2/3 shop · P pause · M mute', x + w / 2, y + h + 44);
};

TL.drawCatchCard = function (ctx, g) {
  if (g.phase !== 'catch' || !g.lastCatch) return;
  var c = g.lastCatch, x = 700, y = 210, w = 430, h = 250;
  ctx.fillStyle = 'rgba(255,248,230,0.97)'; rr(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = '#b7791f'; ctx.lineWidth = 4; rr(ctx, x, y, w, h, 16); ctx.stroke();
  ctx.fillStyle = c.isNew ? '#b7791f' : '#5a7080';
  ctx.font = 'bold 20px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(c.isNew ? '★ NEW SPECIES FOR THE JOURNAL! ★' : 'CAUGHT AND COUNTED', x + w / 2, y + 38);
  TL.drawFishShape(ctx, c.fish, x + w / 2, y + 105, 230, 0, false, 1);
  ctx.fillStyle = '#173a4d'; ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText(c.fish.name, x + w / 2, y + 172);
  ctx.font = '22px Georgia, serif'; ctx.fillStyle = '#3d5a6e';
  ctx.fillText(c.kg.toFixed(1) + ' kg · ' + c.fish.rarity.toUpperCase() + ' · +' + c.coins + ' coins' +
    (c.isRecord ? ' · personal record!' : ''), x + w / 2, y + 206);
  ctx.font = '17px Georgia, serif';
  ctx.fillText('Quota now ' + g.caught + '/' + g.quotaFish + ' fish · ' + g.totalKg.toFixed(1) + '/' + g.quotaKg + ' kg', x + w / 2, y + 234);
};

TL.drawResult = function (ctx, g) {
  if (g.phase !== 'result') return;
  var x = 330, y = 150, w = 620, h = 470;
  ctx.fillStyle = 'rgba(10,28,42,0.55)'; ctx.fillRect(0, 0, TL.W, TL.H);
  ctx.fillStyle = 'rgba(255,248,230,0.98)'; rr(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = '#b7791f'; ctx.lineWidth = 5; rr(ctx, x, y, w, h, 18); ctx.stroke();
  ctx.textAlign = 'center'; ctx.fillStyle = '#173a4d';
  ctx.font = 'bold 40px Georgia, serif';
  ctx.fillText('🔔 THE MARKET BELL', x + w / 2, y + 62);
  var qMet = g.caught >= g.quotaFish && g.totalKg >= g.quotaKg;
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillStyle = qMet ? '#2e7d46' : '#c0503c';
  ctx.fillText(qMet ? 'Quota filled — the market eats well today ✓' : 'Quota missed — the ledger remembers', x + w / 2, y + 104);
  ctx.fillStyle = '#173a4d'; ctx.font = '24px Georgia, serif';
  ctx.fillText(g.caught + ' fish · ' + g.totalKg.toFixed(1) + ' kg · ' + g.coinsEarned + ' coins earned', x + w / 2, y + 148);
  /* this morning's catch, drawn as the log */
  var list = g.runCatch.slice(0, 8);
  list.forEach(function (c, i) {
    var cy = y + 180 + i * 28;
    TL.drawFishShape(ctx, c.fish, x + 120, cy - 8, 64, 0, false, 1);
    ctx.textAlign = 'left'; ctx.fillStyle = '#173a4d'; ctx.font = '21px Georgia, serif';
    ctx.fillText(c.fish.name, x + 190, cy);
    ctx.textAlign = 'right';
    ctx.fillText(c.kg.toFixed(1) + ' kg', x + w - 90, cy);
    ctx.textAlign = 'center';
  });
  if (!list.length) {
    ctx.fillStyle = '#5a7080'; ctx.font = '22px Georgia, serif';
    ctx.fillText('An empty bucket. The fish tell stories about you.', x + w / 2, y + 220);
  }
  var known = TL.SPECIES.filter(function (f) { return g.journal[f.id]; }).length;
  ctx.fillStyle = '#b7791f'; ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText('GRADE  ' + g.grade, x + w / 2, y + h - 78);
  ctx.fillStyle = '#3d5a6e'; ctx.font = '19px Georgia, serif';
  ctx.fillText('Journal ' + known + '/12 species · best morning ' + g.bestKg.toFixed(1) + ' kg', x + w / 2, y + h - 46);
  ctx.font = 'bold 21px Georgia, serif'; ctx.fillStyle = '#173a4d';
  ctx.fillText('Press R / click — tomorrow dawns again', x + w / 2, y + h - 16);
};

TL.drawTitle = function (ctx, g) {
  if (g.phase !== 'aim' || g.casts > 0) return;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(16,38,54,0.82)'; rr(ctx, 340, 150, 600, 128, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,138,0.8)'; ctx.lineWidth = 2; rr(ctx, 340, 150, 600, 128, 16); ctx.stroke();
  ctx.fillStyle = '#fff3d6'; ctx.font = 'bold 36px Georgia, serif';
  ctx.fillText('Cast. Hook on !. Reel in the green.', 640, 202);
  ctx.font = '20px Georgia, serif'; ctx.fillStyle = '#cfe6f2';
  ctx.fillText('Fill the quota before the market bell — 3 minutes of dawn.', 640, 238);
  ctx.font = '16px Georgia, serif';
  ctx.fillText('Space / click · ← → zone · 1/2/3 shop · P pause · M mute', 640, 264);
};

window.TL = TL;
