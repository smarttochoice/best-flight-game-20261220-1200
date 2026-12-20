// Canyon river world: carved river, mesa plateaus, delta, snow ridge north.
// Height is a pure function — terrain, collision and minimap all agree.
'use strict';
function riverX(z) { return 620 * Math.sin(z / 950) + 240 * Math.sin(z / 410 + 1.3); }
function terrainHeight(x, z) {
  let h = fbm(x / 900 + 7, z / 900 + 3) * 210 + fbm(x / 260, z / 260) * 46;
  // Mesa plateaus: quantise a band of the noise into flat tops.
  const mesa = fbm(x / 1400 + 21, z / 1400 + 9);
  if (mesa > 0.58) h += Math.min(150, (mesa - 0.58) * 620);
  // Snow ridge along the north edge.
  if (z > 2300) h += (z - 2300) * 0.22 + fbm(x / 500, z / 500) * 90;
  // Delta plain in the south.
  if (z < -2400) h *= Math.max(0.12, 1 - (-2400 - z) / 900);
  // Carve the river canyon.
  const d = Math.abs(x - riverX(z));
  const carve = clamp(1 - d / 520, 0, 1);
  h = lerp(h, 4 + fbm(x / 180, z / 180) * 7, smooth(carve));
  // Flatten the home airfield pad.
  const ad = Math.hypot(x - AIRFIELD.x, z - AIRFIELD.z);
  if (ad < 620) h = lerp(26, h, smooth(clamp((ad - 260) / 360, 0, 1)));
  return h;
}
const AIRFIELD = { x: 0, z: -2950, heading: 0, runway: 780, width: 64 };
function buildWorld() {
  const rnd = mulberry(20261220);
  // 24 rings on a great loop: up the canyon, over the ridge, home over delta.
  const rings = [];
  for (let i = 0; i < CONFIG.rings; i++) {
    const t = i / CONFIG.rings;
    const ang = t * Math.PI * 2;
    const rx = Math.sin(ang) * 2350 + riverX(Math.cos(ang) * 2600) * 0.35;
    const rz = Math.cos(ang) * 2650 - 150;
    rings.push({
      id: i, x: rx, z: rz, y: Math.max(terrainHeight(rx, rz) + 120, 190 + Math.sin(t * 9.4) * 95),
      r: 62, done: false,
    });
  }
  // 10 thermals: the only fuel stations in the sky.
  const thermals = [];
  for (let i = 0; i < 10; i++) {
    const z = -2600 + i * 580 + rnd() * 220;
    const x = riverX(z) + (rnd() - 0.5) * 1500;
    thermals.push({ x, z, r: 210 + rnd() * 70, top: 620 + rnd() * 160, strength: 0.8 + rnd() * 0.5 });
  }
  const landmarkDefs = [
    ['Copper Dam', 'dam'], ['Bell Tower', 'tower'], ['Glass Observatory', 'dome'],
    ['Old Lighthouse', 'lighthouse'], ['Ferry Bridge', 'bridge'], ['Windmill Row', 'windmill'],
    ['Salt Flats Arch', 'arch'], ['Mine Headframe', 'mine'], ['Cathedral Rock', 'spire'],
    ['Harbour Crane', 'crane'], ['Solar Field', 'solar'], ['Summit Cross', 'cross'],
  ];
  const landmarks = landmarkDefs.map(([name, kind], i) => {
    const ang = (i / 12) * Math.PI * 2 + 0.35;
    const x = Math.sin(ang) * (1500 + (i % 3) * 620);
    const z = Math.cos(ang) * (1750 + (i % 4) * 430) - 100;
    return { id: i, name, kind, x, z, y: terrainHeight(x, z), photographed: false };
  });
  const drops = [];
  for (let i = 0; i < 8; i++) {
    const lm = landmarks[(i * 3 + 1) % 12];
    drops.push({ id: i, x: lm.x + 130, z: lm.z + 90, y: terrainHeight(lm.x + 130, lm.z + 90), done: false, name: lm.name });
  }
  const clouds = [];
  for (let i = 0; i < 46; i++) clouds.push({
    x: (rnd() - 0.5) * 8200, z: (rnd() - 0.5) * 8200,
    y: 560 + rnd() * 340, s: 130 + rnd() * 260, drift: 2 + rnd() * 4,
  });
  const birds = [];
  for (let i = 0; i < 14; i++) birds.push({
    cx: (rnd() - 0.5) * 5000, cz: (rnd() - 0.5) * 5000, r: 120 + rnd() * 200,
    y: 300 + rnd() * 180, ph: rnd() * 6.28, sp: 0.14 + rnd() * 0.12,
  });
  return { rings, thermals, landmarks, drops, clouds, birds };
}
