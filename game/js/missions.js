// 6 contracts, each a chain of objectives. Objective kinds: ring, drop,
// photo, rescue (slow pass by a beacon), ridge (high gate), land.
'use strict';
function buildContracts(world) {
  const R = (i) => ({ kind: 'ring', ring: world.rings[i % 24], label: 'Thread ring ' + ((i % 24) + 1) });
  const D = (i) => ({ kind: 'drop', drop: world.drops[i % 8], label: 'Drop cargo at ' + world.drops[i % 8].name + ' (Space)' });
  const P = (i) => ({ kind: 'photo', landmark: world.landmarks[i % 12], label: 'Photograph ' + world.landmarks[i % 12].name + ' (fly close)' });
  return [
    { name: 'CONTRACT 1 · CANYON POST', pay: 160, palette: 'dawn',
      brief: 'Thread 4 rings up the canyon, drop cargo at the dam.',
      steps: [R(11), R(12), R(13), R(14), D(0)] },
    { name: 'CONTRACT 2 · DELTA SURVEY', pay: 200, palette: 'noon',
      brief: 'Photograph 3 landmarks over the delta, ride a thermal home.',
      steps: [P(4), P(5), P(9), { kind: 'thermal', label: 'Recharge in a thermal column' }] },
    { name: 'CONTRACT 3 · RESCUE BEACON', pay: 260, palette: 'noon',
      brief: 'Slow pass by the rescue beacon, then two cargo drops.',
      steps: [{ kind: 'rescue', x: world.landmarks[8].x, z: world.landmarks[8].z, y: world.landmarks[8].y + 90,
                label: 'Slow pass by the rescue beacon (< 85 kt)' }, D(2), D(5)] },
    { name: 'CONTRACT 4 · RIDGE RUNNER', pay: 320, palette: 'dusk',
      brief: 'Climb the snow ridge through the high gates.',
      steps: [{ kind: 'ridge', x: -900, z: 2650, y: 560, label: 'Cross the west ridge gate (high)' },
              { kind: 'ridge', x: 500, z: 2900, y: 640, label: 'Cross the summit gate (higher)' }, R(2), R(3)] },
    { name: 'CONTRACT 5 · STORM LEDGER', pay: 420, palette: 'storm',
      brief: 'Storm over the canyon: 5 rings, battery discipline.',
      steps: [R(15), R(16), R(17), R(18), R(19)] },
    { name: 'CONTRACT 6 · THE LONG LEDGER', pay: 600, palette: 'dusk',
      brief: 'Everything at once, then land home before dark.',
      steps: [R(20), P(2), D(7), R(22), { kind: 'land', label: 'Land on runway 36 (gear down, slow)' }] },
  ];
}
function objectivePoint(step) {
  if (!step) return null;
  if (step.kind === 'ring') return step.ring;
  if (step.kind === 'drop') return step.drop;
  if (step.kind === 'photo') return { x: step.landmark.x, z: step.landmark.z, y: step.landmark.y + 110 };
  if (step.kind === 'land') return { x: AIRFIELD.x, z: AIRFIELD.z, y: 60 };
  if (step.kind === 'thermal') return null;
  return step;
}
