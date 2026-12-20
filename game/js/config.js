// THERMAL LEDGER — one world rule: the battery only charges inside a thermal.
// Every number in the title is real and counted on the HUD.
'use strict';
const CONFIG = {
  title: 'THERMAL LEDGER',
  rings: 24, contracts: 6, landmarks: 12, medals: 18, modes: 3,
  worldBound: 4300,
  plane: { stall: 52, cruise: 118, maxSpeed: 168, turnRate: 0.62 },
  battery: { drainCruise: 0.55, thermalCharge: 4.2, thermalLift: 9 },
  palettes: {
    dawn:  { skyTop: '#2e6ea8', skyMid: '#7fc4e8', horizon: '#ffd9a0', sun: '#fff3c4', fog: [255, 217, 160] },
    noon:  { skyTop: '#1c6fc4', skyMid: '#63b8ee', horizon: '#d8f2ff', sun: '#ffffff', fog: [216, 242, 255] },
    dusk:  { skyTop: '#3a3f7d', skyMid: '#b45a7d', horizon: '#ffb36b', sun: '#ffd76a', fog: [255, 179, 107] },
    storm: { skyTop: '#33414f', skyMid: '#5d7183', horizon: '#a8b8bd', sun: '#e8ecec', fog: [168, 184, 189] },
  },
  upgrades: [
    { id: 'battery', name: 'BIGGER BATTERY', desc: '+40% charge capacity', costs: [120, 260, 480] },
    { id: 'wing', name: 'LONG WING', desc: 'slower drain, gentler stall', costs: [100, 220, 420] },
    { id: 'motor', name: 'STRONG MOTOR', desc: '+speed and climb', costs: [140, 300, 540] },
  ],
};
const MEDALS = [
  ['first-ring', 'First Ring'], ['rings-8', 'Eight Rings'], ['rings-16', 'Sixteen Rings'],
  ['rings-24', 'All 24 Rings'], ['thermal-ride', 'Thermal Rider'], ['thermal-full', 'Full Charge'],
  ['cargo-hit', 'Cargo Delivered'], ['cargo-3', 'Three Drops'], ['photo-1', 'First Photo'],
  ['photo-6', 'Six Landmarks'], ['photo-12', 'All 12 Landmarks'], ['rescue', 'Rescue Beacon'],
  ['ridge', 'Ridge Runner'], ['landing', 'Clean Landing'], ['contract-1', 'First Contract'],
  ['contract-6', 'All 6 Contracts'], ['rich', '500 Credits'], ['survivor', 'Hull Intact'],
];
