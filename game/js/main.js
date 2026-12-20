// THERMAL LEDGER — game state, contracts, medals, upgrades, win/lose,
// screenshot staging (?shot=1..4 renders real scenes for the contact sheet).
'use strict';
const G = {
  state: 'title', mode: 'contracts', modeLabel: 'THERMAL LEDGER', palette: 'dawn',
  world: null, contracts: [], contractIdx: 0, stepIdx: 0,
  plane: null, input: { bank: 0, pitch: 0, throttleUp: false, throttleDown: false },
  camera: 0, paused: false, time: 0, elapsed: 0, shake: 0, warn: '',
  credits: 0, score: 0, medals: {}, upgrades: { battery: 0, wing: 0, motor: 0 },
  stats: { rings: 0, photos: 0, drops: 0, contracts: 0 },
  cargoFall: [], overlay: null, objectiveText: 'Choose a mode', cam: null,
  readInput: () => {},
};
function toast(G, text) {
  const el = document.getElementById('toast');
  el.textContent = text; el.style.opacity = '1';
  clearTimeout(toast._t); toast._t = setTimeout(() => { el.style.opacity = '0'; }, 2400);
}
function award(G, id) {
  if (G.medals[id]) return;
  G.medals[id] = true;
  const medal = MEDALS.find((m) => m[0] === id);
  toast(G, 'MEDAL — ' + (medal ? medal[1] : id));
  AudioSys.fanfare();
}
function currentStep(G) {
  if (G.mode !== 'contracts' || G.state !== 'flying') return null;
  const c = G.contracts[G.contractIdx];
  return c ? c.steps[G.stepIdx] || null : null;
}
function nearestRing(G) {
  let best = null, bd = 1e12;
  for (const r of G.world.rings) if (!r.done) {
    const d = Math.hypot(G.plane.x - r.x, G.plane.z - r.z);
    if (d < bd) { bd = d; best = r; }
  }
  return best;
}
function startMode(G, mode) {
  G.mode = mode; G.state = 'flying';
  document.getElementById('title').classList.add('hidden');
  AudioSys.start();
  if (mode === 'contracts') beginContract(G, 0);
  else if (mode === 'free') {
    G.modeLabel = 'FREE FLIGHT · 24 RINGS · 12 LANDMARKS';
    G.objectiveText = 'Thread rings, photograph landmarks, ride thermals';
    G.palette = 'noon';
  } else {
    G.modeLabel = 'TIME TRIAL · 24 RINGS';
    G.objectiveText = 'Thread all 24 rings — clock is running';
    G.palette = 'dawn'; G.elapsed = 0;
  }
}
function beginContract(G, idx) {
  G.contractIdx = idx; G.stepIdx = 0;
  const c = G.contracts[idx];
  G.modeLabel = c.name; G.palette = c.palette;
  G.objectiveText = c.brief;
  toast(G, c.name);
}
function completeStep(G, message) {
  G.score += 150; G.credits += 25;
  toast(G, message + '  +150');
  AudioSys.chime();
  G.stepIdx++;
  const c = G.contracts[G.contractIdx];
  if (G.stepIdx >= c.steps.length) {
    G.credits += c.pay; G.score += c.pay * 4; G.stats.contracts++;
    if (G.stats.contracts === 1) award(G, 'contract-1');
    if (G.stats.contracts >= 6) award(G, 'contract-6');
    if (G.credits >= 500) award(G, 'rich');
    if (G.contractIdx >= G.contracts.length - 1) {
      endRun(G, true, 'ALL 6 CONTRACTS DONE — THE LEDGER BALANCES');
      return;
    }
    G.state = 'shop';
    showShop(G, c);
  }
}
function showShop(G, done) {
  const lines = [done.name + ' complete. Pay ' + done.pay + ' credits. Balance: ' + G.credits, ''];
  CONFIG.upgrades.forEach((u, i) => {
    const lvl = G.upgrades[u.id];
    lines.push((i + 1) + ' · ' + u.name + ' Lv' + lvl + ' — ' + u.desc +
      (lvl >= 3 ? '  [MAX]' : '  [' + u.costs[lvl] + ' credits]'));
  });
  lines.push('', 'Next: ' + G.contracts[G.contractIdx + 1].name,
    G.contracts[G.contractIdx + 1].brief);
  G.overlay = { title: 'CONTRACT PAID', lines, footer: 'Press 1/2/3 to upgrade · Enter to fly the next contract' };
}
function buyUpgrade(G, i) {
  const u = CONFIG.upgrades[i], lvl = G.upgrades[u.id];
  if (lvl >= 3) { toast(G, u.name + ' is maxed'); return; }
  if (G.credits < u.costs[lvl]) { toast(G, 'Not enough credits'); return; }
  G.credits -= u.costs[lvl]; G.upgrades[u.id]++;
  toast(G, u.name + ' Lv' + G.upgrades[u.id]);
  AudioSys.chime();
  showShop(G, G.contracts[G.contractIdx]);
}
function nextContract(G) {
  G.overlay = null; G.state = 'flying';
  G.plane.battery = 100; G.plane.hull = Math.min(100, G.plane.hull + 30); G.plane.cargo = 3;
  beginContract(G, G.contractIdx + 1);
}
function onLanded(G) {
  award(G, 'landing');
  if (G.plane.hull > 92) award(G, 'survivor');
  const step = currentStep(G);
  if (step && step.kind === 'land') completeStep(G, 'Landed home');
  else toast(G, 'Landed — battery charging, cargo reloaded');
  AudioSys.chime();
}
function endRun(G, won, title) {
  G.state = won ? 'won' : 'over';
  G.overlay = {
    title,
    lines: [
      'Score ' + G.score + ' · Credits ' + G.credits,
      'Rings ' + G.stats.rings + '/24 · Landmarks ' + G.stats.photos + '/12 · Medals ' +
        Object.keys(G.medals).length + '/18',
      'Contracts ' + G.stats.contracts + '/6' +
        (G.mode === 'trial' ? ' · Time ' + G.elapsed.toFixed(1) + 's' : ''),
      '', won ? 'Every thermal read, every ring threaded.' : 'The canyon keeps the ledger. Fly again.',
    ],
    footer: 'Press Enter to fly again',
  };
  if (won) AudioSys.fanfare();
}
function checkObjectives(G, dt) {
  const p = G.plane, step = currentStep(G);
  // Rings count in every mode.
  for (const ring of G.world.rings) {
    if (ring.done) continue;
    const d = Math.hypot(p.x - ring.x, p.y - ring.y, p.z - ring.z);
    if (d < ring.r + 14) {
      ring.done = true; G.stats.rings++; G.score += 200; G.credits += 15;
      if (G.stats.rings === 1) award(G, 'first-ring');
      if (G.stats.rings === 8) award(G, 'rings-8');
      if (G.stats.rings === 16) award(G, 'rings-16');
      if (G.stats.rings === 24) {
        award(G, 'rings-24');
        if (G.mode === 'trial') endRun(G, true, '24 RINGS IN ' + G.elapsed.toFixed(1) + 's');
        else if (G.mode === 'free') endRun(G, true, 'EVERY RING THREADED');
      }
      if (step && step.kind === 'ring' && step.ring === ring) completeStep(G, 'Ring threaded');
      else { toast(G, 'Ring ' + G.stats.rings + '/24'); AudioSys.chime(); }
    }
  }
  // Landmark photography: close pass.
  for (const lm of G.world.landmarks) {
    if (lm.photographed) continue;
    if (Math.hypot(p.x - lm.x, p.z - lm.z) < 340 && Math.abs(p.y - (lm.y + 110)) < 190) {
      lm.photographed = true; G.stats.photos++; G.score += 180; G.credits += 20;
      if (G.stats.photos === 1) award(G, 'photo-1');
      if (G.stats.photos === 6) award(G, 'photo-6');
      if (G.stats.photos === 12) award(G, 'photo-12');
      if (step && step.kind === 'photo' && step.landmark === lm) completeStep(G, 'Photographed ' + lm.name);
      else { toast(G, 'Photo — ' + lm.name + ' (' + G.stats.photos + '/12)'); AudioSys.blip(1560, 0.15); }
    }
  }
  if (p.inThermal) {
    award(G, 'thermal-ride');
    if (p.battery > 97) award(G, 'thermal-full');
    if (step && step.kind === 'thermal' && p.battery > 88) completeStep(G, 'Battery recharged in the thermal');
  }
  if (!step) return;
  if (step.kind === 'rescue' &&
      Math.hypot(p.x - step.x, p.y - step.y, p.z - step.z) < 210 && p.speed < 86) {
    award(G, 'rescue'); completeStep(G, 'Rescue beacon reached');
  }
  if (step.kind === 'ridge' &&
      Math.hypot(p.x - step.x, p.z - step.z) < 330 && p.y > step.y - 130) {
    award(G, 'ridge'); completeStep(G, 'Ridge gate crossed');
  }
}
function stageShot(G, n) {
  // Real scenes for the contact sheet: same code, posed aircraft.
  document.getElementById('title').classList.add('hidden');
  G.state = 'flying'; G.mode = 'contracts';
  const p = G.plane, w = G.world;
  const aimAt = (tx, tz) => { p.heading = Math.atan2(tx - p.x, tz - p.z); };
  if (n === 1) { // Ring run up the canyon at dawn, thermal ahead.
    beginContract(G, 0);
    const ring = w.rings[11];
    p.x = ring.x - Math.sin(0.4) * 430; p.z = ring.z - Math.cos(0.4) * 430;
    p.y = ring.y + 6; aimAt(ring.x, ring.z); p.speed = 128; p.battery = 74; p.bank = 0.24;
    G.stats.rings = 3; G.score = 1450; G.credits = 210;
  } else if (n === 2) { // Cargo drop over the dam, noon.
    beginContract(G, 2); G.stepIdx = 1;
    const drop = w.drops[2];
    p.x = drop.x - 520; p.z = drop.z - 640; p.y = drop.y + 240; aimAt(drop.x, drop.z);
    p.speed = 104; p.battery = 58; p.cargo = 2; p.gear = false;
    G.stats.rings = 9; G.stats.photos = 4; G.score = 3900; G.credits = 460;
    G.cargoFall.push({ x: drop.x - 210, y: drop.y + 150, z: drop.z - 260, vy: -20, vx: 0, vz: 0, born: 0, hit: false });
  } else if (n === 3) { // Ridge gates at dusk over snow.
    beginContract(G, 3);
    p.x = -1250; p.z = 2050; p.y = 590; aimAt(-900, 2650);
    p.speed = 142; p.battery = 46; p.bank = -0.3;
    G.stats.rings = 14; G.stats.photos = 7; G.score = 6200; G.credits = 780;
  } else { // Final landing, runway 36 ahead, gear down.
    beginContract(G, 5); G.stepIdx = 4;
    p.x = AIRFIELD.x - 210; p.z = AIRFIELD.z - 760; p.y = 112; aimAt(AIRFIELD.x, AIRFIELD.z + 200);
    p.speed = 88; p.battery = 33; p.gear = true; p.pitch = -0.08;
    G.stats.rings = 21; G.stats.photos = 10; G.score = 9100; G.credits = 1240;
  }
  for (let i = 0; i < G.stats.rings; i++) w.rings[i].done = true;
  for (let i = 0; i < G.stats.photos; i++) w.landmarks[i].photographed = true;
  G.medals = { 'first-ring': 1, 'thermal-ride': 1, 'cargo-hit': 1 };
  const el = document.getElementById('toast');
  el.textContent = ''; el.style.opacity = '0';
  window.__shotReady = true;
}
function init() {
  const canvas = document.getElementById('view');
  ctx = canvas.getContext('2d');
  const fit = () => {
    canvas.width = window.innerWidth; canvas.height = window.innerHeight;
    W = canvas.width; H = canvas.height;
  };
  fit(); window.addEventListener('resize', fit);
  G.world = buildWorld();
  G.contracts = buildContracts(G.world);
  G.plane = newPlane();
  bindInput(G);
  document.getElementById('m-contracts').addEventListener('click', () => startMode(G, 'contracts'));
  document.getElementById('m-free').addEventListener('click', () => startMode(G, 'free'));
  document.getElementById('m-trial').addEventListener('click', () => startMode(G, 'trial'));
  const shot = new URLSearchParams(location.search).get('shot');
  if (shot) stageShot(G, Number(shot));
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    G.time += dt;
    G.shake = Math.max(0, G.shake - dt * 1.6);
    if (G.state === 'flying' && !G.paused) {
      G.elapsed += dt;
      G.readInput();
      if (!shot) stepPhysics(G, dt);
      else { G.plane.bank = lerp(G.plane.bank, G.plane.bank, 1); }
      checkObjectives(G, dt);
      AudioSys.update(G.plane);
    }
    render(G);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
window.addEventListener('DOMContentLoaded', init);
