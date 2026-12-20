// Chase-camera renderer: projected terrain mesh (river canyon, mesas, delta,
// snow ridge), thermal columns, rings, landmarks, runway, detailed aircraft.
// Canvas 2D, no assets, no network.
'use strict';
let ctx, W = 1280, H = 720;
function makeCamera(G) {
  const p = G.plane;
  const dist = G.camera === 2 ? 86 : G.camera === 1 ? 0 : 44;
  const up = G.camera === 2 ? 26 : G.camera === 1 ? 4 : 13;
  const fx = Math.sin(p.heading), fz = Math.cos(p.heading);
  const cam = { x: p.x - fx * dist, y: p.y + up, z: p.z - fz * dist };
  const pitch = p.pitch * 0.55 - 0.06;
  const fwd = { x: fx * Math.cos(pitch), y: Math.sin(pitch), z: fz * Math.cos(pitch) };
  const right = { x: fz, y: 0, z: -fx };
  const upv = { // fwd x right = up
    x: fwd.y * right.z - fwd.z * right.y,
    y: fwd.z * right.x - fwd.x * right.z,
    z: fwd.x * right.y - fwd.y * right.x,
  };
  return { cam, fwd, right, upv, f: H * 0.92 };
}
function project(C, x, y, z) {
  const dx = x - C.cam.x, dy = y - C.cam.y, dz = z - C.cam.z;
  const cz = dx * C.fwd.x + dy * C.fwd.y + dz * C.fwd.z;
  if (cz < 3) return null;
  const cx = dx * C.right.x + dy * C.right.y + dz * C.right.z;
  const cy = dx * C.upv.x + dy * C.upv.y + dz * C.upv.z;
  return { x: W / 2 + (cx / cz) * C.f, y: H * 0.52 - (cy / cz) * C.f, z: cz, s: C.f / cz };
}
function fogMix(rgb, depth, fog) {
  const t = clamp((depth - 900) / 3400, 0, 0.82);
  return 'rgb(' + Math.round(lerp(rgb[0], fog[0], t)) + ',' +
    Math.round(lerp(rgb[1], fog[1], t)) + ',' + Math.round(lerp(rgb[2], fog[2], t)) + ')';
}
function terrainColor(h, slope) {
  if (h < 10) return [38, 138, 168];            // river / delta water
  if (h < 22) return [214, 190, 128];           // sand banks
  if (h < 95) return [96, 158, 84];             // green valley
  if (h < 175) return [168, 128, 82];           // ochre mesa skirts
  if (h < 275) return [146, 96, 70];            // red rock
  if (h < 380) return [122, 104, 96];           // grey crags
  return [240, 246, 250];                       // snow ridge
}
function drawSky(G) {
  const pal = CONFIG.palettes[G.palette];
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, pal.skyTop); g.addColorStop(0.52, pal.skyMid); g.addColorStop(0.78, pal.horizon);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // Sun with halo, fixed bearing so turns read against it.
  const C = G.cam;
  const sunDir = { x: -0.55, y: 0.34, z: 0.76 };
  const cz = sunDir.x * C.fwd.x + sunDir.y * C.fwd.y + sunDir.z * C.fwd.z;
  if (cz > 0.12) {
    const cx = sunDir.x * C.right.x + sunDir.z * C.right.z;
    const cy = sunDir.x * C.upv.x + sunDir.y * C.upv.y + sunDir.z * C.upv.z;
    const sx = W / 2 + (cx / cz) * C.f, sy = H * 0.52 - (cy / cz) * C.f;
    const halo = ctx.createRadialGradient(sx, sy, 8, sx, sy, 190);
    halo.addColorStop(0, pal.sun); halo.addColorStop(0.25, 'rgba(255,240,200,0.55)');
    halo.addColorStop(1, 'rgba(255,240,200,0)');
    ctx.fillStyle = halo; ctx.fillRect(sx - 200, sy - 200, 400, 400);
    ctx.fillStyle = pal.sun; ctx.beginPath(); ctx.arc(sx, sy, 34, 0, 6.29); ctx.fill();
  }
  if (G.palette === 'storm') { // rain streaks
    ctx.strokeStyle = 'rgba(220,235,245,0.35)'; ctx.lineWidth = 1.4; ctx.beginPath();
    for (let i = 0; i < 90; i++) {
      const x = (hash2(i, Math.floor(G.time * 9)) * W + G.time * 260) % W;
      const y = (hash2(Math.floor(G.time * 9), i) * H + G.time * 640) % H;
      ctx.moveTo(x, y); ctx.lineTo(x - 7, y + 22);
    }
    ctx.stroke();
  }
}
function drawTerrain(G) {
  const C = G.cam, p = G.plane, pal = CONFIG.palettes[G.palette];
  const step = 115, n = 52;
  const ox = Math.round(p.x / step) * step, oz = Math.round(p.z / step) * step;
  const pts = [];
  for (let j = 0; j <= n; j++) {
    pts.push([]);
    for (let i = 0; i <= n; i++) {
      const x = ox + (i - n / 2) * step, z = oz + (j - n / 2) * step;
      const h = terrainHeight(x, z);
      pts[j].push({ x, z, h, pr: project(C, x, h, z) });
    }
  }
  const quads = [];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const a = pts[j][i], b = pts[j][i + 1], c = pts[j + 1][i + 1], d = pts[j + 1][i];
    if (!a.pr || !b.pr || !c.pr || !d.pr) continue;
    const depth = (a.pr.z + b.pr.z + c.pr.z + d.pr.z) / 4;
    if (depth > 5600) continue;
    quads.push({ a, b, c, d, depth, h: (a.h + b.h + c.h + d.h) / 4,
                 slope: Math.abs(a.h - c.h) + Math.abs(b.h - d.h) });
  }
  quads.sort((q1, q2) => q2.depth - q1.depth);
  for (const q of quads) {
    let rgb = terrainColor(q.h, q.slope);
    const shade = clamp(1 - q.slope / 260, 0.62, 1.06);
    rgb = [rgb[0] * shade, rgb[1] * shade, rgb[2] * shade];
    ctx.fillStyle = fogMix(rgb, q.depth, pal.fog);
    ctx.beginPath();
    ctx.moveTo(q.a.pr.x, q.a.pr.y); ctx.lineTo(q.b.pr.x, q.b.pr.y);
    ctx.lineTo(q.c.pr.x, q.c.pr.y); ctx.lineTo(q.d.pr.x, q.d.pr.y);
    ctx.closePath(); ctx.fill();
  }
}
function poly(C, points, fill) {
  const pr = points.map((pt) => project(C, pt[0], pt[1], pt[2]));
  if (pr.some((v) => !v)) return null;
  ctx.fillStyle = fill; ctx.beginPath();
  ctx.moveTo(pr[0].x, pr[0].y);
  for (let i = 1; i < pr.length; i++) ctx.lineTo(pr[i].x, pr[i].y);
  ctx.closePath(); ctx.fill();
  return pr;
}
function drawRunway(G) {
  const C = G.cam, a = AIRFIELD;
  const hw = a.width / 2, hl = a.runway / 2, y = 27;
  poly(C, [[a.x - hw, y, a.z - hl], [a.x + hw, y, a.z - hl], [a.x + hw, y, a.z + hl], [a.x - hw, y, a.z + hl]], '#3c4348');
  for (let i = -5; i <= 5; i++) { // centreline dashes + threshold bars
    poly(C, [[a.x - 3, y + 0.4, a.z + i * 66], [a.x + 3, y + 0.4, a.z + i * 66],
             [a.x + 3, y + 0.4, a.z + i * 66 + 34], [a.x - 3, y + 0.4, a.z + i * 66 + 34]], '#f4f6f8');
  }
  for (const s of [-1, 1]) for (let i = -2; i <= 2; i++) {
    poly(C, [[a.x + i * 12 - 4, y + 0.4, a.z + s * (hl - 46)], [a.x + i * 12 + 4, y + 0.4, a.z + s * (hl - 46)],
             [a.x + i * 12 + 4, y + 0.4, a.z + s * (hl - 8)], [a.x + i * 12 - 4, y + 0.4, a.z + s * (hl - 8)]], '#ffd76a');
  }
  // Hangars + windsock beside the strip.
  for (let i = 0; i < 3; i++) {
    const hx = a.x + 120 + i * 74, hz = a.z - 190 + i * 150;
    poly(C, [[hx - 26, 27, hz - 20], [hx + 26, 27, hz - 20], [hx + 26, 27, hz + 20], [hx - 26, 27, hz + 20]], '#7d8a92');
    poly(C, [[hx - 26, 27, hz + 20], [hx + 26, 27, hz + 20], [hx + 16, 52, hz], [hx - 16, 52, hz]], '#b3541e');
  }
  const sock = project(C, a.x - 90, 62, a.z + 60);
  if (sock && sock.z < 2600) {
    ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(1, sock.s * 1.2);
    ctx.beginPath(); ctx.moveTo(sock.x, sock.y); ctx.lineTo(sock.x, sock.y + 26 * sock.s); ctx.stroke();
    ctx.fillStyle = '#ff7a2f'; ctx.beginPath();
    ctx.moveTo(sock.x, sock.y); ctx.lineTo(sock.x + 30 * sock.s, sock.y + 5 * sock.s);
    ctx.lineTo(sock.x, sock.y + 10 * sock.s); ctx.closePath(); ctx.fill();
  }
}
function drawThermal(G, th) {
  const C = G.cam;
  const base = project(C, th.x, terrainHeight(th.x, th.z), th.z);
  const top = project(C, th.x, th.top, th.z);
  if (!base || !top || base.z > 5200 || base.z < 260) return;
  const wBase = th.r * base.s, wTop = th.r * 0.72 * top.s;
  const grad = ctx.createLinearGradient(0, top.y, 0, base.y);
  grad.addColorStop(0, 'rgba(140,240,255,0.02)');
  grad.addColorStop(0.6, 'rgba(140,240,255,0.13)');
  grad.addColorStop(1, 'rgba(255,215,106,0.20)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(base.x - wBase, base.y); ctx.lineTo(top.x - wTop, top.y);
  ctx.lineTo(top.x + wTop, top.y); ctx.lineTo(base.x + wBase, base.y);
  ctx.closePath(); ctx.fill();
  // Rising spiral rings inside the column — the visible fuel gauge.
  ctx.strokeStyle = 'rgba(190,250,255,0.75)';
  for (let i = 0; i < 5; i++) {
    const t = ((G.time * 0.16 + i / 5) % 1);
    const y = lerp(base.y, top.y, t);
    const w = lerp(wBase, wTop, t) * 0.62;
    ctx.lineWidth = Math.max(1, 3.2 * base.s);
    ctx.beginPath(); ctx.ellipse(base.x + Math.sin(G.time * 2 + i) * w * 0.12, y, w, w * 0.16, 0, 0, 6.29); ctx.stroke();
  }
}
function drawRing(G, ring, isTarget) {
  const C = G.cam;
  const pr = project(C, ring.x, ring.y, ring.z);
  if (!pr || pr.z > 5400) return;
  const r = ring.r * pr.s;
  if (r < 2) return;
  const pulse = 1 + Math.sin(G.time * 4) * 0.04;
  ctx.lineWidth = Math.max(2, r * 0.13);
  ctx.strokeStyle = ring.done ? 'rgba(120,220,150,0.55)' : isTarget ? '#ffd76a' : 'rgba(255,170,60,0.9)';
  ctx.shadowColor = isTarget ? '#ffd76a' : 'transparent';
  ctx.shadowBlur = isTarget ? 22 : 0;
  ctx.beginPath(); ctx.arc(pr.x, pr.y, r * pulse, 0, 6.29); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = Math.max(1, r * 0.045);
  ctx.beginPath(); ctx.arc(pr.x, pr.y, r * 0.86 * pulse, 0, 6.29); ctx.stroke();
  if (isTarget && pr.z < 2400) {
    ctx.fillStyle = '#ffd76a'; ctx.font = '700 ' + Math.max(13, r * 0.34) + 'px Verdana';
    ctx.textAlign = 'center'; ctx.fillText('RING ' + (ring.id + 1), pr.x, pr.y - r - 12);
  }
}
function drawLandmark(G, lm) {
  const C = G.cam;
  const pr = project(C, lm.x, lm.y, lm.z);
  if (!pr || pr.z > 4800) return;
  const s = pr.s, x = pr.x, y = pr.y;
  const body = lm.photographed ? '#9fd8a8' : '#e8e2d4', roof = '#b3541e';
  ctx.fillStyle = body; ctx.strokeStyle = 'rgba(40,50,60,0.5)';
  const box = (dx, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(x + dx * s - w * s / 2, y - h * s, w * s, h * s); };
  if (lm.kind === 'tower' || lm.kind === 'lighthouse') {
    box(0, 26, 130, body); box(0, 40, 26, roof);
    ctx.fillStyle = '#ffe98a'; ctx.beginPath(); ctx.arc(x, y - 140 * s, 9 * s, 0, 6.29); ctx.fill();
  } else if (lm.kind === 'dome') {
    box(0, 90, 46, body);
    ctx.fillStyle = '#7fc4e8'; ctx.beginPath(); ctx.arc(x, y - 46 * s, 44 * s, Math.PI, 0); ctx.fill();
  } else if (lm.kind === 'dam') {
    box(0, 260, 74, '#aab4ba'); box(0, 260, 12, '#5d7183');
  } else if (lm.kind === 'bridge') {
    box(-90, 16, 92, '#8a5a3a'); box(90, 16, 92, '#8a5a3a'); box(0, 300, 14, '#c47b4a');
  } else if (lm.kind === 'windmill') {
    for (let i = -1; i <= 1; i++) {
      box(i * 70, 12, 96, '#e8e2d4');
      ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(1, 4 * s);
      for (let b = 0; b < 3; b++) {
        const a = G.time * 1.6 + b * 2.09 + i;
        ctx.beginPath(); ctx.moveTo(x + i * 70 * s, y - 100 * s);
        ctx.lineTo(x + i * 70 * s + Math.cos(a) * 42 * s, y - 100 * s + Math.sin(a) * 42 * s); ctx.stroke();
      }
    }
  } else if (lm.kind === 'arch') {
    ctx.strokeStyle = '#c47b4a'; ctx.lineWidth = Math.max(2, 20 * s);
    ctx.beginPath(); ctx.arc(x, y, 78 * s, Math.PI, 0); ctx.stroke();
  } else if (lm.kind === 'solar') {
    for (let i = 0; i < 4; i++) box(-120 + i * 80, 64, 20, '#2456a8');
  } else if (lm.kind === 'spire' || lm.kind === 'cross') {
    ctx.fillStyle = '#a86a4a'; ctx.beginPath();
    ctx.moveTo(x - 44 * s, y); ctx.lineTo(x, y - 190 * s); ctx.lineTo(x + 44 * s, y); ctx.closePath(); ctx.fill();
    if (lm.kind === 'cross') { box(0, 10, 60, '#fff'); ctx.fillStyle = '#fff'; ctx.fillRect(x - 24 * s, y - 216 * s, 48 * s, 10 * s); }
  } else { // mine / crane
    box(-30, 14, 120, '#6b4a2f'); box(30, 14, 120, '#6b4a2f'); box(0, 190, 14, '#8a5a3a');
  }
  if (pr.z < 2200) {
    ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.font = '700 ' + Math.max(11, 17 * s) + 'px Verdana';
    ctx.textAlign = 'center'; ctx.fillText(lm.name.toUpperCase(), x, y - 168 * s);
  }
}
function drawCloudsBirds(G) {
  const C = G.cam;
  for (const cl of G.world.clouds) {
    const pr = project(C, cl.x + (G.time * cl.drift) % 400, cl.y, cl.z);
    if (!pr || pr.z > 5600 || pr.z < 650) continue;
    const r = Math.min(cl.s * pr.s, 300);
    ctx.fillStyle = G.palette === 'storm' ? 'rgba(90,105,118,0.75)' : 'rgba(255,255,255,0.82)';
    for (const [dx, dy, rr] of [[0, 0, 1], [-0.7, 0.14, 0.66], [0.72, 0.12, 0.7], [0.2, -0.22, 0.6]]) {
      ctx.beginPath(); ctx.ellipse(pr.x + dx * r, pr.y + dy * r * 0.4, r * rr, r * rr * 0.36, 0, 0, 6.29); ctx.fill();
    }
  }
  ctx.strokeStyle = 'rgba(30,40,50,0.8)'; ctx.lineWidth = 2;
  for (const b of G.world.birds) {
    const a = G.time * b.sp + b.ph;
    const pr = project(C, b.cx + Math.cos(a) * b.r, b.y + Math.sin(G.time * 2 + b.ph) * 8, b.cz + Math.sin(a) * b.r);
    if (!pr || pr.z > 2200) continue;
    const w = Math.max(3, 16 * pr.s), flap = Math.sin(G.time * 9 + b.ph) * w * 0.4;
    ctx.beginPath();
    ctx.moveTo(pr.x - w, pr.y - flap); ctx.quadraticCurveTo(pr.x, pr.y + w * 0.3, pr.x + w, pr.y - flap);
    ctx.stroke();
  }
}
function drawAircraft(G) {
  if (G.camera === 1) return; // cockpit: panel only
  const p = G.plane;
  const scale = G.camera === 2 ? 0.62 : 1;
  const cx = W / 2, cy = H * 0.62 + Math.sin(G.time * 2.1) * 3;
  ctx.save();
  ctx.translate(cx, cy); ctx.rotate(-p.bank * 0.82); ctx.scale(scale, scale);
  // Prop blur disc ahead of the nose.
  ctx.fillStyle = 'rgba(230,240,245,0.20)';
  ctx.beginPath(); ctx.ellipse(0, -92, 62, 13, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(0, -92, 62, 13, 0, 0, 6.29); ctx.stroke();
  // Long glider wing (the thermal hunter) with lit tips.
  const wing = ctx.createLinearGradient(-260, 0, 260, 0);
  wing.addColorStop(0, '#e4572e'); wing.addColorStop(0.5, '#f7f3e8'); wing.addColorStop(1, '#e4572e');
  ctx.fillStyle = wing;
  ctx.beginPath();
  ctx.moveTo(-268, 26); ctx.quadraticCurveTo(-120, -16, -26, -22);
  ctx.lineTo(26, -22); ctx.quadraticCurveTo(120, -16, 268, 26);
  ctx.quadraticCurveTo(120, 8, 24, 10); ctx.lineTo(-24, 10);
  ctx.quadraticCurveTo(-120, 8, -268, 26); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath(); ctx.arc(-262, 22, 7, 0, 6.29); ctx.arc(262, 22, 7, 0, 6.29); ctx.fill();
  // Fuselage, canopy, tail.
  const fus = ctx.createLinearGradient(0, -120, 0, 96);
  fus.addColorStop(0, '#fdfaf2'); fus.addColorStop(0.6, '#e8dfca'); fus.addColorStop(1, '#c9b896');
  ctx.fillStyle = fus;
  ctx.beginPath();
  ctx.moveTo(0, -96); ctx.quadraticCurveTo(38, -52, 34, 2);
  ctx.quadraticCurveTo(30, 52, 12, 92); ctx.lineTo(-12, 92);
  ctx.quadraticCurveTo(-30, 52, -34, 2); ctx.quadraticCurveTo(-38, -52, 0, -96);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e4572e'; ctx.fillRect(-33, 30, 66, 13);
  const canopy = ctx.createLinearGradient(0, -86, 0, -26);
  canopy.addColorStop(0, '#bfe9ff'); canopy.addColorStop(1, '#2e6ea8');
  ctx.fillStyle = canopy;
  ctx.beginPath(); ctx.ellipse(0, -42, 23, 30, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath(); ctx.ellipse(-8, -54, 7, 14, -0.3, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#e4572e';
  ctx.beginPath(); ctx.moveTo(-72, 96); ctx.lineTo(0, 66); ctx.lineTo(72, 96); ctx.lineTo(58, 108); ctx.lineTo(-58, 108); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(0, 58); ctx.lineTo(9, 104); ctx.lineTo(-9, 104); ctx.closePath();
  ctx.fillStyle = '#b3541e'; ctx.fill();
  if (p.gear) {
    ctx.strokeStyle = '#333'; ctx.lineWidth = 5;
    for (const sx of [-24, 24]) {
      ctx.beginPath(); ctx.moveTo(sx, 26); ctx.lineTo(sx * 1.5, 58); ctx.stroke();
      ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(sx * 1.5, 62, 10, 0, 6.29); ctx.fill();
    }
  }
  ctx.restore();
}
function render(G) {
  G.cam = makeCamera(G);
  if (G.shake > 0.01) {
    ctx.save();
    ctx.translate((Math.random() - 0.5) * G.shake * 16, (Math.random() - 0.5) * G.shake * 16);
  }
  drawSky(G);
  drawTerrain(G);
  drawRunway(G);
  const items = [];
  for (const th of G.world.thermals) items.push({ z: Math.hypot(G.plane.x - th.x, G.plane.z - th.z), fn: () => drawThermal(G, th) });
  for (const lm of G.world.landmarks) items.push({ z: Math.hypot(G.plane.x - lm.x, G.plane.z - lm.z), fn: () => drawLandmark(G, lm) });
  const step = currentStep(G);
  for (const ring of G.world.rings) items.push({ z: Math.hypot(G.plane.x - ring.x, G.plane.z - ring.z), fn: () => drawRing(G, ring, step && step.kind === 'ring' && step.ring === ring) });
  for (const d of G.world.drops) if (!d.done) items.push({ z: Math.hypot(G.plane.x - d.x, G.plane.z - d.z), fn: () => {
    const pr = project(G.cam, d.x, d.y + 4, d.z);
    if (!pr || pr.z > 3200) return;
    ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = Math.max(2, 5 * pr.s);
    ctx.beginPath(); ctx.ellipse(pr.x, pr.y, 95 * pr.s, 26 * pr.s, 0, 0, 6.29); ctx.stroke();
  } });
  items.sort((a, b) => b.z - a.z);
  for (const it of items) it.fn();
  // Falling cargo crates.
  for (const c of G.cargoFall) {
    const pr = project(G.cam, c.x, c.y, c.z);
    if (!pr) continue;
    const s = Math.max(3, 16 * pr.s);
    ctx.fillStyle = '#c47b4a'; ctx.fillRect(pr.x - s / 2, pr.y - s / 2, s, s);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(pr.x, pr.y - s, s * 0.9, Math.PI, 0); ctx.stroke();
  }
  drawCloudsBirds(G);
  drawAircraft(G);
  if (G.shake > 0.01) ctx.restore();
  drawHUD(G);
}
