// HUD: lit instrument panel, altitude/speed tapes, compass heading, battery
// (thermal charge), hull, mission + counters, minimap, objective arrow.
'use strict';
function panel(x, y, w, h, alpha) {
  ctx.fillStyle = 'rgba(6,32,46,' + (alpha || 0.78) + ')';
  ctx.strokeStyle = 'rgba(143,227,255,0.55)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill(); ctx.stroke();
}
function gauge(cx, cy, r, frac, label, value, color) {
  ctx.fillStyle = '#0d2f42'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(143,227,255,0.7)'; ctx.lineWidth = 2; ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    ctx.strokeStyle = i > 8 ? '#ff7a2f' : '#bfe6f5'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (r - 7), cy + Math.sin(a) * (r - 7));
    ctx.lineTo(cx + Math.cos(a) * (r - 2), cy + Math.sin(a) * (r - 2)); ctx.stroke();
  }
  const a = Math.PI * 0.75 + clamp(frac, 0, 1) * Math.PI * 1.5;
  ctx.strokeStyle = color; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * (r - 10), cy + Math.sin(a) * (r - 10)); ctx.stroke();
  ctx.fillStyle = '#ffd76a'; ctx.beginPath(); ctx.arc(cx, cy, 4, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#dff4ff'; ctx.font = '700 11px Verdana'; ctx.textAlign = 'center';
  ctx.fillText(label, cx, cy + r + 13);
  ctx.font = '700 14px Verdana'; ctx.fillStyle = '#fff';
  ctx.fillText(value, cx, cy + r * 0.52);
}
function tape(x, y, w, h, value, step, label, unit) {
  panel(x, y, w, h);
  ctx.save(); ctx.beginPath(); ctx.rect(x + 2, y + 2, w - 4, h - 4); ctx.clip();
  ctx.fillStyle = '#dff4ff'; ctx.font = '700 12px Verdana'; ctx.textAlign = 'center';
  const base = Math.round(value / step) * step;
  for (let v = base - step * 4; v <= base + step * 4; v += step) {
    const yy = y + h / 2 - (v - value) * (h / (step * 6));
    ctx.fillText(String(Math.round(v)), x + w / 2, yy + 4);
    ctx.strokeStyle = 'rgba(191,230,245,0.6)';
    ctx.beginPath(); ctx.moveTo(x + 6, yy); ctx.lineTo(x + 16, yy); ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath(); ctx.moveTo(x + w, y + h / 2 - 8); ctx.lineTo(x + w + 12, y + h / 2); ctx.lineTo(x + w, y + h / 2 + 8); ctx.closePath(); ctx.fill();
  ctx.font = '700 12px Verdana'; ctx.textAlign = 'center';
  ctx.fillText(label + ' ' + Math.round(value) + unit, x + w / 2, y - 8);
}
function drawHUD(G) {
  const p = G.plane;
  const headingDeg = ((p.heading * 180 / Math.PI) % 360 + 360) % 360;
  // Compass strip (heading) top centre.
  panel(W / 2 - 230, 12, 460, 44);
  ctx.save(); ctx.beginPath(); ctx.rect(W / 2 - 226, 14, 452, 40); ctx.clip();
  ctx.font = '700 15px Verdana'; ctx.textAlign = 'center';
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  for (let d = -60; d <= 60; d += 15) {
    const deg = ((Math.round(headingDeg / 15) * 15 + d) % 360 + 360) % 360;
    const x = W / 2 + (d - (headingDeg - Math.round(headingDeg / 15) * 15)) * 6.4;
    ctx.fillStyle = deg % 45 === 0 ? '#ffd76a' : '#dff4ff';
    ctx.fillText(deg % 45 === 0 ? dirs[deg / 45] : String(deg), x, 40);
  }
  ctx.restore();
  ctx.fillStyle = '#ff7a2f';
  ctx.beginPath(); ctx.moveTo(W / 2 - 8, 56); ctx.lineTo(W / 2 + 8, 56); ctx.lineTo(W / 2, 68); ctx.closePath(); ctx.fill();
  ctx.font = '700 13px Verdana'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
  ctx.fillText('HDG ' + String(Math.round(headingDeg)).padStart(3, '0') + '°', W / 2, 84);
  // Altitude + speed tapes.
  tape(18, H / 2 - 130, 74, 260, p.y * 3.28, 200, 'ALT', ' FT');
  tape(W - 92, H / 2 - 130, 74, 260, p.speed * 1.94, 20, 'SPD', ' KT');
  // Mission + counters panel top-left.
  panel(14, 12, 372, 118);
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffd76a'; ctx.font = '700 16px Verdana';
  ctx.fillText(G.modeLabel, 28, 38);
  ctx.fillStyle = '#fff'; ctx.font = '700 14px Verdana';
  const step = currentStep(G);
  ctx.fillText(step ? step.label : G.objectiveText, 28, 62);
  ctx.fillStyle = '#8fe3ff'; ctx.font = '700 13px Verdana';
  ctx.fillText('RINGS ' + G.stats.rings + '/24 · LANDMARKS ' + G.stats.photos + '/12 · MEDALS ' +
    Object.keys(G.medals).length + '/18', 28, 86);
  ctx.fillText('CREDITS ' + G.credits + ' · SCORE ' + G.score + ' · CARGO ' + p.cargo +
    (G.mode === 'trial' ? ' · TIME ' + G.elapsed.toFixed(1) + 's' : ''), 28, 108);
  // Minimap top-right: river, rings, thermals, plane.
  const mx = W - 206, my = 12, ms = 192;
  panel(mx, my, ms, ms);
  const toMap = (x, z) => [mx + ms / 2 + x / 9000 * ms, my + ms / 2 - z / 9000 * ms];
  ctx.strokeStyle = 'rgba(80,190,230,0.9)'; ctx.lineWidth = 3; ctx.beginPath();
  for (let z = -4300; z <= 4300; z += 300) {
    const [x, y] = toMap(riverX(z), z);
    if (z === -4300) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  for (const th of G.world.thermals) {
    const [x, y] = toMap(th.x, th.z);
    ctx.fillStyle = 'rgba(140,240,255,0.85)'; ctx.beginPath(); ctx.arc(x, y, 4, 0, 6.29); ctx.fill();
  }
  for (const r of G.world.rings) {
    const [x, y] = toMap(r.x, r.z);
    ctx.fillStyle = r.done ? '#7ddc96' : '#ffd76a'; ctx.beginPath(); ctx.arc(x, y, 3, 0, 6.29); ctx.fill();
  }
  const [ax, ay] = toMap(AIRFIELD.x, AIRFIELD.z);
  ctx.fillStyle = '#fff'; ctx.fillRect(ax - 3, ay - 9, 6, 18);
  const [px, py] = toMap(p.x, p.z);
  ctx.save(); ctx.translate(px, py); ctx.rotate(p.heading);
  ctx.fillStyle = '#ff7a2f'; ctx.beginPath();
  ctx.moveTo(0, -9); ctx.lineTo(6, 7); ctx.lineTo(-6, 7); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#dff4ff'; ctx.font = '700 10px Verdana'; ctx.textAlign = 'center';
  ctx.fillText('THERMALS = FUEL', mx + ms / 2, my + ms - 7);
  // Objective arrow + distance.
  const pt = objectivePoint(step) || (G.mode !== 'contracts' ? nearestRing(G) : null);
  if (pt) {
    const bearing = Math.atan2(pt.x - p.x, pt.z - p.z);
    const rel = angDiff(bearing, p.heading);
    const dist = Math.round(Math.hypot(pt.x - p.x, pt.z - p.z));
    ctx.save(); ctx.translate(W / 2, 128); ctx.rotate(rel);
    ctx.fillStyle = '#ffd76a'; ctx.beginPath();
    ctx.moveTo(0, -20); ctx.lineTo(11, 8); ctx.lineTo(-11, 8); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#fff'; ctx.font = '700 14px Verdana'; ctx.textAlign = 'center';
    ctx.fillText(dist + ' m', W / 2, 166);
  }
  // Lit instrument panel along the bottom (cockpit sill in every camera).
  const py0 = H - 118;
  const grad = ctx.createLinearGradient(0, py0, 0, H);
  grad.addColorStop(0, 'rgba(16,44,60,0.92)'); grad.addColorStop(1, 'rgba(5,20,30,0.97)');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.roundRect(W / 2 - 430, py0, 860, 132, 18); ctx.fill();
  ctx.strokeStyle = 'rgba(255,215,106,0.65)'; ctx.lineWidth = 2; ctx.stroke();
  gauge(W / 2 - 340, py0 + 52, 40, p.battery / 100, p.inThermal ? 'CHARGING ▲' : 'BATTERY',
    Math.round(p.battery) + '%', p.battery < 20 ? '#ff5544' : '#7ddc96');
  gauge(W / 2 - 210, py0 + 52, 40, p.speed / 190, 'AIRSPEED', Math.round(p.speed * 1.94) + '', '#8fe3ff');
  gauge(W / 2 - 80, py0 + 52, 40, ((headingDeg % 360) / 360), 'HEADING', String(Math.round(headingDeg)).padStart(3, '0') + '°', '#ffd76a');
  gauge(W / 2 + 50, py0 + 52, 40, p.y / 900, 'ALTITUDE', Math.round(p.y * 3.28) + '', '#bfe6f5');
  gauge(W / 2 + 180, py0 + 52, 40, p.hull / 100, 'HULL', Math.round(p.hull) + '%', p.hull < 35 ? '#ff5544' : '#7ddc96');
  gauge(W / 2 + 310, py0 + 52, 40, p.throttle, 'THROTTLE', Math.round(p.throttle * 100) + '%', '#ffab4a');
  // Gear + thermal lamps.
  ctx.font = '700 12px Verdana'; ctx.textAlign = 'center';
  ctx.fillStyle = p.gear ? '#7ddc96' : '#5d7183';
  ctx.beginPath(); ctx.arc(W / 2 - 398, py0 + 34, 8, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#dff4ff'; ctx.fillText('GEAR', W / 2 - 398, py0 + 58);
  ctx.fillStyle = p.inThermal ? '#8ff0ff' : '#5d7183';
  ctx.beginPath(); ctx.arc(W / 2 + 398, py0 + 34, 8, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#dff4ff'; ctx.fillText('THERMAL', W / 2 + 398, py0 + 58);
  if (G.warn) {
    ctx.fillStyle = 'rgba(160,30,20,0.85)';
    ctx.beginPath(); ctx.roundRect(W / 2 - 260, 186, 520, 38, 9); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '700 18px Verdana';
    ctx.fillText(G.warn, W / 2, 211);
  }
  if (G.overlay) drawOverlay(G);
}
function drawOverlay(G) {
  ctx.fillStyle = 'rgba(4,22,34,0.72)'; ctx.fillRect(0, 0, W, H);
  panel(W / 2 - 360, H / 2 - 190, 720, 380, 0.94);
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffd76a'; ctx.font = '700 34px Verdana';
  ctx.fillText(G.overlay.title, W / 2, H / 2 - 128);
  ctx.fillStyle = '#fff'; ctx.font = '16px Verdana';
  G.overlay.lines.forEach((line, i) => ctx.fillText(line, W / 2, H / 2 - 82 + i * 28));
  ctx.fillStyle = '#8fe3ff'; ctx.font = '700 16px Verdana';
  ctx.fillText(G.overlay.footer, W / 2, H / 2 + 148);
}
