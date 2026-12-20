// Flight model: throttle, bank turn, pitch energy, stall, battery + thermal
// charge (the world rule), hull damage, cargo fall, landing judgement.
'use strict';
function newPlane() {
  return {
    x: AIRFIELD.x, z: AIRFIELD.z - 320, y: 150, heading: 0, pitch: 0.04, bank: 0,
    speed: 112, throttle: 0.62, battery: 100, hull: 100, gear: false,
    cargo: 3, vy: 0, inThermal: false, landed: false, crashed: false,
  };
}
function stepPhysics(G, dt) {
  const p = G.plane, inp = G.input;
  const up = G.upgrades;
  if (inp.throttleUp) p.throttle = clamp(p.throttle + dt * 0.55, 0, 1);
  if (inp.throttleDown) p.throttle = clamp(p.throttle - dt * 0.55, 0, 1);
  const bankTarget = clamp(inp.bank, -1, 1) * 0.95;
  p.bank = lerp(p.bank, bankTarget, 1 - Math.exp(-dt * 3.2));
  const pitchTarget = clamp(inp.pitch, -1, 1) * 0.42;
  p.pitch = lerp(p.pitch, pitchTarget, 1 - Math.exp(-dt * 2.4));
  const stallSpeed = CONFIG.plane.stall - up.wing * 4;
  const motorBoost = 1 + up.motor * 0.09;
  const targetSpeed = (38 + p.throttle * 118) * motorBoost - p.pitch * 62;
  p.speed = lerp(p.speed, targetSpeed, 1 - Math.exp(-dt * 0.55));
  const turn = Math.sin(p.bank) * CONFIG.plane.turnRate * clamp(p.speed / 110, 0.4, 1.25);
  p.heading += turn * dt;
  // Battery: drains with throttle, charges ONLY inside a thermal column.
  p.inThermal = false;
  for (const th of G.world.thermals) {
    const d = Math.hypot(p.x - th.x, p.z - th.z);
    if (d < th.r && p.y < th.top) {
      p.inThermal = true;
      const cap = 100 + up.battery * 40;
      p.battery = clamp(p.battery + CONFIG.battery.thermalCharge * th.strength * dt * (100 / cap), 0, 100);
      p.vy += CONFIG.battery.thermalLift * th.strength * dt * 2.2;
    }
  }
  const drain = CONFIG.battery.drainCruise * (0.35 + p.throttle) * (1 - up.wing * 0.13);
  if (!p.inThermal) p.battery = clamp(p.battery - drain * dt, 0, 100);
  if (p.battery <= 0) p.throttle = 0; // dead motor: glide or fall
  let vy = Math.sin(p.pitch) * p.speed * 0.62;
  if (p.speed < stallSpeed) vy -= (stallSpeed - p.speed) * 0.85; // stall sink
  p.vy = lerp(p.vy, vy, 1 - Math.exp(-dt * 1.8));
  const fx = Math.sin(p.heading), fz = Math.cos(p.heading);
  p.x += fx * p.speed * dt;
  p.z += fz * p.speed * dt;
  p.y += p.vy * dt;
  p.y = clamp(p.y, 4, 980);
  if (Math.abs(p.x) > CONFIG.worldBound || Math.abs(p.z) > CONFIG.worldBound) {
    G.warn = 'TURN BACK — EDGE OF THE LEDGER';
  } else if (p.battery < 18 && !p.inThermal) G.warn = 'BATTERY LOW — FIND A THERMAL';
  else if (p.speed < stallSpeed + 6) G.warn = 'STALL — NOSE DOWN';
  else G.warn = '';
  // Ground contact: landing judgement or damage.
  const ground = terrainHeight(p.x, p.z);
  const onRunway = Math.abs(p.x - AIRFIELD.x) < AIRFIELD.width &&
    Math.abs(p.z - AIRFIELD.z) < AIRFIELD.runway / 2;
  if (p.y <= ground + 7) {
    p.y = ground + 7;
    if (onRunway && p.gear && p.speed < 98 && p.vy > -16) {
      if (!p.landed) { p.landed = true; onLanded(G); }
      p.speed = Math.max(0, p.speed - dt * 26);
      p.battery = clamp(p.battery + dt * 9, 0, 100);
      p.hull = clamp(p.hull + dt * 4, 0, 100);
      p.cargo = 3;
    } else if (p.vy < -22 || !p.gear || p.speed > 130) {
      damage(G, clamp((-p.vy - 8) * 1.6 + (p.gear ? 0 : 14), 4, 46));
      p.vy = Math.abs(p.vy) * 0.32; p.y += 12;
    } else {
      damage(G, 3); p.vy = 6; p.y += 8;
    }
  } else p.landed = false;
  // Cargo in flight.
  for (const c of G.cargoFall) {
    c.vy -= 55 * dt; c.y += c.vy * dt;
    c.x += c.vx * dt; c.z += c.vz * dt;
    if (c.y <= terrainHeight(c.x, c.z) + 3 && !c.hit) {
      c.hit = true;
      const step = currentStep(G);
      if (step && step.kind === 'drop' &&
          Math.hypot(c.x - step.drop.x, c.z - step.drop.z) < 190) completeStep(G, 'Cargo delivered');
      else toast(G, 'Cargo down — off target');
    }
  }
  G.cargoFall = G.cargoFall.filter((c) => !c.hit || G.time - c.born < 2.5);
}
function damage(G, amount) {
  const p = G.plane;
  p.hull = clamp(p.hull - amount, 0, 100);
  G.shake = Math.min(1, G.shake + amount / 40);
  if (p.hull <= 0 && !p.crashed) { p.crashed = true; endRun(G, false, 'HULL GONE — THE LEDGER CLOSES'); }
}
function dropCargo(G) {
  const p = G.plane;
  if (p.cargo <= 0) { toast(G, 'No cargo aboard — land to reload'); return; }
  p.cargo--;
  G.cargoFall.push({
    x: p.x, y: p.y - 6, z: p.z, vy: -4,
    vx: Math.sin(p.heading) * p.speed * 0.55, vz: Math.cos(p.heading) * p.speed * 0.55,
    born: G.time, hit: false,
  });
  AudioSys.blip(320, 0.12);
}
